# RAW V569 experimental branding and fixed-window sizing for Steinberg EditorHost.
# Changes only the native EditorHost top-level HWND: NOT the VST3 plug-in code.
[CmdletBinding()]
param([Parameter(Mandatory=$true)][int]$TargetProcessId)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class RawV569Window {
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
    # Remove resizable border and maximize button; leave ordinary title and minimize controls.
    if([IntPtr]::Size -eq 8){
      $style=[RawV569Window]::GetWindowLongPtr64($hwnd,-16).ToInt64()
      $newStyle=$style -band (-bnot ([long]0x00040000 -bor [long]0x00010000))
      [void][RawV569Window]::SetWindowLongPtr64($hwnd,-16,[IntPtr]::new($newStyle))
    }else{
      $style=[RawV569Window]::GetWindowLong32($hwnd,-16)
      $newStyle=$style -band (-bnot (0x00040000 -bor 0x00010000))
      [void][RawV569Window]::SetWindowLong32($hwnd,-16,$newStyle)
    }
    $rect=[RawV569Window+RECT]::new()
    if(-not [RawV569Window]::GetWindowRect($hwnd,[ref]$rect)){exit 2}
    $screen=[System.Windows.Forms.Screen]::FromHandle($hwnd).WorkingArea
    # Prefer full usable editor, but never extend beyond the monitor work area.
    $width=[Math]::Min(1260,[Math]::Max(640,$screen.Width-24))
    $height=[Math]::Min(880,[Math]::Max(480,$screen.Height-24))
    $left=$screen.Left+[Math]::Floor(($screen.Width-$width)/2)
    $top=$screen.Top+[Math]::Floor(($screen.Height-$height)/2)
    [void][RawV569Window]::SetWindowPos($hwnd,[IntPtr]::Zero,$left,$top,$width,$height,0x0024)
    exit 0
  }
  Start-Sleep -Milliseconds 150
}
throw 'EDITORHOST_WINDOW_TIMEOUT'
