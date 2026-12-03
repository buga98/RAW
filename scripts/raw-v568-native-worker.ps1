# RAW V5.72 — persistent Windows EditorHost capture/input worker with plugin-only client capture.
# Keeps Win32 interop and System.Drawing loaded once rather than booting
# a new PowerShell process for every screenshot or mouse action.
# stdin: ONE compact JSON object per line, allowed action frame/down/move/up.
# stdout: ONE compact JSON response per line. No unsolicited stdout.
# Requires foreground logged-in studio Windows desktop. Visible-window capture only.
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class RawV568Win32 {
  [StructLayout(LayoutKind.Sequential)] public struct RECT {
    public int Left,Top,Right,Bottom;
  }
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X,Y; }
  [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool ClientToScreen(IntPtr h, ref POINT pt);
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr hdc, uint flags);
  public delegate bool EnumWindowHandler(IntPtr hwnd,IntPtr ignored);
  [DllImport("user32.dll")] public static extern bool EnumChildWindows(IntPtr hwnd,EnumWindowHandler callback,IntPtr ignored);
  public static IntPtr FindPluginView(IntPtr parent,int parentWidth,int parentHeight) {
    IntPtr result=IntPtr.Zero;
    long largest=0;
    RECT outer;
    if(!GetWindowRect(parent,out outer))return IntPtr.Zero;
    EnumChildWindows(parent,(hwnd,unused)=>{
      RECT r;
      if(!IsWindowVisible(hwnd)||!GetWindowRect(hwnd,out r))return true;
      int w=r.Right-r.Left,h=r.Bottom-r.Top;
      if(w<420||h<260||w>parentWidth||h>parentHeight)return true;
      if(r.Left<outer.Left||r.Top<outer.Top||r.Right>outer.Right||r.Bottom>outer.Bottom)return true;
      long area=(long)w*h;
      if(area>largest){largest=area;result=hwnd;}
      return true;
    },IntPtr.Zero);
    return result;
  }
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x,int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint flags,uint dx,uint dy,uint data,UIntPtr extra);
}
'@
function Invoke-RawEditorCommand($cmd) {
  $action=[string]$cmd.action
  if(@('frame','down','move','up') -cnotcontains $action){ throw 'INVALID_ACTION' }
  $window=Get-Process -Name 'editorhost' -ErrorAction SilentlyContinue |
    Where-Object { $_.MainWindowHandle -ne [IntPtr]::Zero -and
      [RawV568Win32]::IsWindowVisible($_.MainWindowHandle) -and
      -not [RawV568Win32]::IsIconic($_.MainWindowHandle) } |
    Select-Object -First 1
  if(-not $window){ throw 'EDITORHOST_WINDOW_NOT_FOUND' }
  $hwnd=$window.MainWindowHandle
  # Capture the actual plugin HOST CLIENT AREA, never the Windows title bar.
  $client=[RawV568Win32+RECT]::new()
  $origin=[RawV568Win32+POINT]::new()
  if(-not [RawV568Win32]::GetClientRect($hwnd,[ref]$client) -or
     -not [RawV568Win32]::ClientToScreen($hwnd,[ref]$origin)){
    throw 'EDITOR_CLIENT_RECT_FAILED'
  }
  $width=$client.Right-$client.Left; $height=$client.Bottom-$client.Top
  $captureScope='editor-client'
  if($env:RAW_V572_PLUGIN_CHILD_CROP -eq '1'){
    $child=[RawV568Win32]::FindPluginView($hwnd,$width,$height)
    if($child -ne [IntPtr]::Zero){
      $childClient=[RawV568Win32+RECT]::new()
      $childOrigin=[RawV568Win32+POINT]::new()
      if([RawV568Win32]::GetClientRect($child,[ref]$childClient) -and
         [RawV568Win32]::ClientToScreen($child,[ref]$childOrigin)){
        $cw=$childClient.Right-$childClient.Left;$ch=$childClient.Bottom-$childClient.Top
        if($cw -ge 420 -and $ch -ge 260 -and $cw -le $width -and $ch -le $height){
          $width=$cw;$height=$ch;$origin=$childOrigin;$captureScope='plugin-view';$hwnd=$child
        }
      }
    }
  }
  if($width -lt 200 -or $height -lt 150 -or $width -gt 3000 -or $height -gt 2200){
    throw 'INVALID_EDITOR_CLIENT_SIZE'
  }
  if($action -ceq 'frame') {
    $bmp=[System.Drawing.Bitmap]::new($width,$height)
    try{
      $gfx=[System.Drawing.Graphics]::FromImage($bmp)
      try{
        # V572 opt-in: capture from this HWND itself. PrintWindow avoids
        # publishing other Windows desktop windows over the VST3.
        # Some accelerated plugin editors do NOT paint via PrintWindow; use
        # RAW_V572_WINDOW_CAPTURE=0 to fall back to previously proven V568.
        if($env:RAW_V572_WINDOW_CAPTURE -eq '1'){
          $hdc=$gfx.GetHdc()
          try{
            # PW_CLIENTONLY (1) + PW_RENDERFULLCONTENT (2)
            $ok=[RawV568Win32]::PrintWindow($hwnd,$hdc,3)
          }finally{$gfx.ReleaseHdc($hdc)}
          if(-not $ok){throw 'PRINTWINDOW_UNSUPPORTED_USE_LEGACY_CAPTURE'}
        }else{
          $gfx.CopyFromScreen($origin.X,$origin.Y,0,0,[System.Drawing.Size]::new($width,$height))
        }
      }finally{$gfx.Dispose()}
      $stream=[System.IO.MemoryStream]::new()
      try{
        # JPEG encoder quality 64 trades screen-detail against tunnel latency.
        $codec=[System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
          Where-Object { $_.MimeType -eq 'image/jpeg' } | Select-Object -First 1
        $parameters=[System.Drawing.Imaging.EncoderParameters]::new(1)
        try{
          $parameters.Param[0]=[System.Drawing.Imaging.EncoderParameter]::new(
            [System.Drawing.Imaging.Encoder]::Quality,[long]72)
          $bmp.Save($stream,$codec,$parameters)
        }finally{$parameters.Dispose()}
        return @{ok=$true;width=$width;height=$height;image=[Convert]::ToBase64String($stream.ToArray());captureMode=$(if($env:RAW_V572_WINDOW_CAPTURE -eq '1'){'window'}else{'client-screen'});captureScope=$captureScope}
      }finally{$stream.Dispose()}
    }finally{$bmp.Dispose()}
  }
  $x=[double]$cmd.x; $y=[double]$cmd.y
  if([double]::IsNaN($x) -or [double]::IsNaN($y) -or
    [double]::IsInfinity($x) -or [double]::IsInfinity($y) -or
    $x -lt 0 -or $x -gt 1 -or $y -lt 0 -or $y -gt 1){throw 'INVALID_POINTER'}
  $px=$origin.X+[Math]::Min($width-1,[Math]::Max(0,[Math]::Floor($x*$width)))
  $py=$origin.Y+[Math]::Min($height-1,[Math]::Max(0,[Math]::Floor($y*$height)))
  [void][RawV568Win32]::SetForegroundWindow($window.MainWindowHandle)
  [void][RawV568Win32]::SetCursorPos($px,$py)
  if($action -ceq 'down') {[RawV568Win32]::mouse_event(0x0002,0,0,0,[UIntPtr]::Zero)}
  if($action -ceq 'up') {[RawV568Win32]::mouse_event(0x0004,0,0,0,[UIntPtr]::Zero)}
  return @{ok=$true;action=$action}
}
try{
 while($null -ne ($line=[Console]::In.ReadLine())){
   try{
     if($line.Length -gt 256){throw 'INVALID_COMMAND_SIZE'}
     $cmd=ConvertFrom-Json -InputObject $line -ErrorAction Stop
     $result=Invoke-RawEditorCommand $cmd
     [Console]::Out.WriteLine((ConvertTo-Json -InputObject $result -Depth 3 -Compress))
   }catch{
     $message=[string]$_.Exception.Message
     [Console]::Out.WriteLine((ConvertTo-Json -InputObject @{ok=$false;error=$message.Substring(0,[Math]::Min(180,$message.Length))} -Compress))
   }
 }
}finally{
 # Prevent any stuck left mouse button when the worker terminates normally.
 [RawV568Win32]::mouse_event(0x0004,0,0,0,[UIntPtr]::Zero)
}
