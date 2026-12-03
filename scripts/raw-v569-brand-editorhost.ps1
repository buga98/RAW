# RAW V570: original VST3 EditorHost RAW branding, content-fit default and bounded resize.
# Changes only the native EditorHost top-level HWND: NOT the VST3 plug-in code.
[CmdletBinding()]
param([Parameter(Mandatory=$true)][int]$TargetProcessId)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class RawV569Window {
  [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr context);
  [StructLayout(LayoutKind.Sequential)] public struct RECT {
    public int Left,Top,Right,Bottom;
  }
  [DllImport("user32.dll",CharSet=CharSet.Unicode,SetLastError=true)]
  public static extern bool SetWindowText(IntPtr hwnd,string text);
  [DllImport("user32.dll",EntryPoint="GetWindowLongPtrW",SetLastError=true)]
  public static extern IntPtr GetWindowLongPtr64(IntPtr hwnd,int index);
  [DllImport("user32.dll",EntryPoint="SetWindowLongPtrW",SetLastError=true)]
  public static extern IntPtr SetWindowLongPtr64(IntPtr hwnd,int index,IntPtr value);
  [DllImport("user32.dll",EntryPoint="GetWindowLongW",SetLastError=true)]
  public static extern int GetWindowLong32(IntPtr hwnd,int index);
  [DllImport("user32.dll",EntryPoint="SetWindowLongW",SetLastError=true)]
  public static extern int SetWindowLong32(IntPtr hwnd,int index,int value);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hwnd,out RECT rect);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr hwnd,IntPtr after,int x,int y,int width,int height,uint flags);
}
'@
# -4 = PER_MONITOR_AWARE_V2. Prevent virtualized 125% Windows scaling from
# turning a 1310px window request into a ~1638px oversized black host.
[void][RawV569Window]::SetProcessDpiAwarenessContext([IntPtr]::new(-4))
for($attempt=0;$attempt -lt 100;$attempt++){
  $p=Get-Process -Id $TargetProcessId -ErrorAction SilentlyContinue
  if(-not $p){exit 1}
  $p.Refresh()
  $hwnd=$p.MainWindowHandle
  if($hwnd -ne [IntPtr]::Zero){
    Start-Sleep -Milliseconds 450
    $p.Refresh();$hwnd=$p.MainWindowHandle
    if($hwnd -eq [IntPtr]::Zero){continue}
    [void][RawV569Window]::SetWindowText($hwnd,'RAW - Remote Audio Workstation')
    # Keep WS_THICKFRAME + WS_MAXIMIZEBOX so the user can resize normally.
    if([IntPtr]::Size -eq 8){
      $style=[RawV569Window]::GetWindowLongPtr64($hwnd,-16).ToInt64()
      $newStyle=$style -bor [long]0x00040000 -bor [long]0x00010000
      [void][RawV569Window]::SetWindowLongPtr64($hwnd,-16,[IntPtr]::new($newStyle))
    }else{
      $style=[RawV569Window]::GetWindowLong32($hwnd,-16)
      $newStyle=$style -bor 0x00040000 -bor 0x00010000
      [void][RawV569Window]::SetWindowLong32($hwnd,-16,$newStyle)
    }
    $rect=[RawV569Window+RECT]::new()
    if(-not [RawV569Window]::GetWindowRect($hwnd,[ref]$rect)){exit 2}
    $screen=[System.Windows.Forms.Screen]::FromHandle($hwnd).WorkingArea
    # Original Bettermaker editor draws approximately 1250x760 at 100% scale.
    # Initial host window should fit editor including native border/title bar.
    $width=[Math]::Min(1310,[Math]::Max(640,$screen.Width-20))
    $height=[Math]::Min(825,[Math]::Max(480,$screen.Height-20))
    $left=$screen.Left+[Math]::Floor(($screen.Width-$width)/2)
    $top=$screen.Top+[Math]::Floor(($screen.Height-$height)/2)
    [void][RawV569Window]::SetWindowPos($hwnd,[IntPtr]::Zero,$left,$top,$width,$height,0x0024)
    # This pilot monitors the actual host rectangle to prevent clipping when the
    # user resizes. A production VST3 host should enforce WM_GETMINMAXINFO in C++.
    $minimumWidth=[Math]::Min(1260,[Math]::Max(640,$screen.Width-20))
    $minimumHeight=[Math]::Min(785,[Math]::Max(480,$screen.Height-20))
    while($true){
      Start-Sleep -Milliseconds 350
      $current=Get-Process -Id $TargetProcessId -ErrorAction SilentlyContinue
      if(-not $current){exit 0}
      $current.Refresh()
      if($current.MainWindowHandle -ne $hwnd){exit 0}
      $currentRect=[RawV569Window+RECT]::new()
      if(-not [RawV569Window]::GetWindowRect($hwnd,[ref]$currentRect)){exit 0}
      $actualWidth=$currentRect.Right-$currentRect.Left
      $actualHeight=$currentRect.Bottom-$currentRect.Top
      if($actualWidth -lt $minimumWidth -or $actualHeight -lt $minimumHeight){
        $clampedWidth=[Math]::Max($minimumWidth,$actualWidth)
        $clampedHeight=[Math]::Max($minimumHeight,$actualHeight)
        [void][RawV569Window]::SetWindowPos($hwnd,[IntPtr]::Zero,0,0,$clampedWidth,$clampedHeight,0x0026)
      }
    }
    exit 0
  }
  Start-Sleep -Milliseconds 150
}
throw 'EDITORHOST_WINDOW_TIMEOUT'
