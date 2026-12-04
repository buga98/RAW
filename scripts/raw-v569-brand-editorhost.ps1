# RAW V579: native vendor EditorHost floating window ergonomics.
# Preserve native VST3 editor scale and window size. Do not imitate vendor UI.
# Do not force Bettermaker dimensions on WesAudio ngBusComp/ngTubeComp.
[CmdletBinding()]
param(
 [Parameter(Mandatory=$true)][ValidateRange(1,2147483647)][int]$TargetProcessId,
 [Parameter(Mandatory=$false)][ValidateSet('bettermaker','ngBusComp','ngTubeComp')][string]$DeviceId='bettermaker'
)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class RawV579FloatingEditor {
  [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr context);
  [StructLayout(LayoutKind.Sequential)] public struct RECT {
    public int Left,Top,Right,Bottom;
  }
  [DllImport("user32.dll",CharSet=CharSet.Unicode,SetLastError=true)]
  public static extern bool SetWindowText(IntPtr hwnd,string text);
  [DllImport("user32.dll",SetLastError=true)] public static extern bool ShowWindowAsync(IntPtr hwnd,int cmd);
  [DllImport("user32.dll",SetLastError=true)] public static extern bool SetForegroundWindow(IntPtr hwnd);
  [DllImport("user32.dll",SetLastError=true)]
  public static extern bool GetWindowRect(IntPtr hwnd,out RECT rect);
  [DllImport("user32.dll",SetLastError=true)]
  public static extern bool SetWindowPos(IntPtr hwnd,IntPtr after,int x,int y,int width,int height,uint flags);
}
'@
# Match native Windows pixel coordinates on 125%/150% scaled desktops.
[void][RawV579FloatingEditor]::SetProcessDpiAwarenessContext([IntPtr]::new(-4))
$titles=@{
 bettermaker='Bettermaker Mastering Equalizer'
 ngBusComp='WesAudio ngBusComp'
 ngTubeComp='WesAudio ngTubeComp'
}
for($attempt=0;$attempt -lt 100;$attempt++){
  $p=Get-Process -Id $TargetProcessId -ErrorAction SilentlyContinue
  if(-not $p){exit 1}
  $p.Refresh()
  $hwnd=$p.MainWindowHandle
  if($hwnd -eq [IntPtr]::Zero){
    Start-Sleep -Milliseconds 150
    continue
  }
  # VST3 editor may take a short time to set its preferred native dimensions.
  Start-Sleep -Milliseconds 400
  $p.Refresh()
  $hwnd=$p.MainWindowHandle
  if($hwnd -eq [IntPtr]::Zero){continue}
  [void][RawV579FloatingEditor]::SetWindowText($hwnd,('RAW Studio | '+$titles[$DeviceId]+' | Original VST3'))
  $rect=[RawV579FloatingEditor+RECT]::new()
  if(-not [RawV579FloatingEditor]::GetWindowRect($hwnd,[ref]$rect)){exit 2}
  $screen=[System.Windows.Forms.Screen]::FromHandle($hwnd).WorkingArea
  $width=[Math]::Max(1,$rect.Right-$rect.Left)
  $height=[Math]::Max(1,$rect.Bottom-$rect.Top)
  # Center within usable Windows work area; preserve vendor-controlled native
  # width/height and top-level HWND styling. Windows taskbar remains accessible.
  # On small screens, keep top-left accessible: vendor plugin zoom (e.g. WesAudio
  # 100% dropdown) must do any actual scaling to avoid cut-off/incorrect clicks.
  $left=$screen.Left+[Math]::Max(0,[Math]::Floor(($screen.Width-$width)/2))
  $top=$screen.Top+[Math]::Max(0,[Math]::Floor(($screen.Height-$height)/2))
  # SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE | SWP_SHOWWINDOW
  [void][RawV579FloatingEditor]::ShowWindowAsync($hwnd,9)
  [void][RawV579FloatingEditor]::SetWindowPos(
     $hwnd,[IntPtr]::Zero,$left,$top,0,0,0x0055)
  # Best effort: Windows foreground focus protection may refuse this request.
  [void][RawV579FloatingEditor]::SetForegroundWindow($hwnd)
  exit 0
}
throw 'EDITORHOST_WINDOW_TIMEOUT'
