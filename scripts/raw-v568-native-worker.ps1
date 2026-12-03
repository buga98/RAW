# RAW V5.68 — persistent Windows EditorHost capture/input worker.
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
  $rect=[RawV568Win32+RECT]::new()
  if(-not [RawV568Win32]::GetWindowRect($window.MainWindowHandle,[ref]$rect)){
    throw 'GET_WINDOW_RECT_FAILED'
  }
  $width=$rect.Right-$rect.Left; $height=$rect.Bottom-$rect.Top
  if($width -lt 200 -or $height -lt 150 -or $width -gt 3000 -or $height -gt 2200){
    throw 'INVALID_EDITOR_WINDOW_SIZE'
  }
  if($action -ceq 'frame') {
    $bmp=[System.Drawing.Bitmap]::new($width,$height)
    try{
      $gfx=[System.Drawing.Graphics]::FromImage($bmp)
      try{
        $gfx.CopyFromScreen($rect.Left,$rect.Top,0,0,[System.Drawing.Size]::new($width,$height))
      }finally{$gfx.Dispose()}
      $stream=[System.IO.MemoryStream]::new()
      try{
        $bmp.Save($stream,[System.Drawing.Imaging.ImageFormat]::Jpeg)
        return @{ok=$true;width=$width;height=$height;image=[Convert]::ToBase64String($stream.ToArray())}
      }finally{$stream.Dispose()}
    }finally{$bmp.Dispose()}
  }
  $x=[double]$cmd.x; $y=[double]$cmd.y
  if([double]::IsNaN($x) -or [double]::IsNaN($y) -or
    [double]::IsInfinity($x) -or [double]::IsInfinity($y) -or
    $x -lt 0 -or $x -gt 1 -or $y -lt 0 -or $y -gt 1){throw 'INVALID_POINTER'}
  $px=$rect.Left+[Math]::Min($width-1,[Math]::Max(0,[Math]::Floor($x*$width)))
  $py=$rect.Top+[Math]::Min($height-1,[Math]::Max(0,[Math]::Floor($y*$height)))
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
