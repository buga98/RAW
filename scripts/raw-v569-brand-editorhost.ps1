# RAW V581: native vendor EditorHost ready-first floating windows.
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
  public delegate bool EnumWindowsProc(IntPtr hwnd,IntPtr param);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumWindowsProc callback,IntPtr param);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hwnd,out uint pid);
  [DllImport("user32.dll")] public static extern IntPtr GetWindow(IntPtr hwnd,uint command);
  public static IntPtr FindProcessEditor(int processId){
    IntPtr result=IntPtr.Zero;
    long largest=0;
    EnumWindows((hwnd,param)=>{
      uint pid;
      GetWindowThreadProcessId(hwnd,out pid);
      if(pid!=(uint)processId || GetWindow(hwnd,4)!=IntPtr.Zero)return true;
      RECT rect;
      if(!GetWindowRect(hwnd,out rect))return true;
      long area=(long)(rect.Right-rect.Left)*(rect.Bottom-rect.Top);
      if(area>largest && area>=120000){largest=area;result=hwnd;}
      return true;
    },IntPtr.Zero);
    return result;
  }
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
  $hwnd=[RawV579FloatingEditor]::FindProcessEditor($TargetProcessId)
  if($hwnd -eq [IntPtr]::Zero){
    Start-Sleep -Milliseconds 150
    continue
  }
  # VST3 editor may take a short time to set its preferred native dimensions.
  Start-Sleep -Milliseconds 400
  $p.Refresh()
  $hwnd=[RawV579FloatingEditor]::FindProcessEditor($TargetProcessId)
  if($hwnd -eq [IntPtr]::Zero){continue}
  [void][RawV579FloatingEditor]::SetWindowText($hwnd,('RAW Studio | '+$titles[$DeviceId]+' | Original VST3'))
  $rect=[RawV579FloatingEditor+RECT]::new()
  if(-not [RawV579FloatingEditor]::GetWindowRect($hwnd,[ref]$rect)){exit 2}
  $screen=[System.Windows.Forms.Screen]::FromHandle($hwnd).WorkingArea
  $width=[Math]::Max(1,$rect.Right-$rect.Left)
  $height=[Math]::Max(1,$rect.Bottom-$rect.Top)
  # V581: size Bettermaker only. Its previous 1000x630 EditorHost cut
  # off the lower controls. Clamp to the current monitor work area.
  # The vendor GUI might not scale/reflow and must be hardware-tested.
  $targetWidth=$width
  $targetHeight=$height
  if($DeviceId -eq 'bettermaker'){
    $targetWidth=[Math]::Min([Math]::Max($width,1250),[Math]::Max(1,$screen.Width-24))
    $targetHeight=[Math]::Min([Math]::Max($height,840),[Math]::Max(1,$screen.Height-24))
  }
  # V580: restore ONLY the previous coordinates of this allowlisted vendor
  # editor. Window dimensions always belong to the original VST3 vendor.
  # One file per device avoids inter-process updates clobbering other devices.
  $layoutDir=Join-Path $env:LOCALAPPDATA 'RAW\\plugin-windows'
  $layoutFile=Join-Path $layoutDir ($DeviceId+'.json')
  $saved=$null
  if(Test-Path -LiteralPath $layoutFile){
    try{
      $saved=Get-Content -LiteralPath $layoutFile -Raw | ConvertFrom-Json
    }catch{ $saved=$null }
  }
  # Center within usable Windows work area; preserve vendor-controlled native
  # width/height and top-level HWND styling. Windows taskbar remains accessible.
  # On small screens, keep top-left accessible: vendor plugin zoom (e.g. WesAudio
  # 100% dropdown) must do any actual scaling to avoid cut-off/incorrect clicks.
  $left=$screen.Left+[Math]::Max(0,[Math]::Floor(($screen.Width-$targetWidth)/2))
  $top=$screen.Top+[Math]::Max(0,[Math]::Floor(($screen.Height-$targetHeight)/2))
  # Do not restore an inaccessible window after disconnecting an external
  # monitor. Require an 80px visible grab area on an attached display.
  if($null -ne $saved -and $null -ne $saved.left -and $null -ne $saved.top){
    try{
      $x=[int]$saved.left; $y=[int]$saved.top
      $visible=$false
      foreach($display in [System.Windows.Forms.Screen]::AllScreens){
        $area=$display.WorkingArea
        if(($x+80) -gt $area.Left -and $x -lt ($area.Right-80) -and
           ($y+80) -gt $area.Top -and $y -lt ($area.Bottom-80)){
          $visible=$true; break
        }
      }
      if($visible){$left=$x;$top=$y}
    }catch{}
  }
  # Host was started with STARTF_USESHOWWINDOW hidden; arrange it first.
  # The plugin is only revealed after size and position are settled.
  # SWP_NOZORDER | SWP_NOACTIVATE (no SHOWWINDOW).
  # Non-Bettermaker keeps SWP_NOSIZE and its original vendor dimensions.
  $flags=0x0015
  if($DeviceId -eq 'bettermaker'){$flags=0x0014}
  if(-not [RawV579FloatingEditor]::SetWindowPos(
     $hwnd,[IntPtr]::Zero,$left,$top,$targetWidth,$targetHeight,$flags)){exit 3}
  [void][RawV579FloatingEditor]::ShowWindowAsync($hwnd,5)
  # Best effort: Windows foreground focus protection may refuse this request.
  [void][RawV579FloatingEditor]::SetForegroundWindow($hwnd)
  # The Electron caller waits for this actual HWND-ready signal.
  [Console]::Out.WriteLine('RAW_EDITOR_READY')
  # Track user drag moves while EditorHost is open; save only the top-left.
  # Never persist raw audio, plugin settings, tokens, or arbitrary window data.
  # Ignore stale handles and stop when this specific process exits.
  $initialStart=$p.StartTime
  $lastSaved=''
  while($true){
    Start-Sleep -Milliseconds 900
    $current=Get-Process -Id $TargetProcessId -ErrorAction SilentlyContinue
    if(-not $current){break}
    try{if($current.StartTime -ne $initialStart){break}}catch{break}
    $current.Refresh()
    $currentHwnd=[RawV579FloatingEditor]::FindProcessEditor($TargetProcessId)
    if($currentHwnd -eq [IntPtr]::Zero){continue}
    $currentRect=[RawV579FloatingEditor+RECT]::new()
    if(-not [RawV579FloatingEditor]::GetWindowRect($currentHwnd,[ref]$currentRect)){continue}
    $loc=([string]$currentRect.Left)+','+([string]$currentRect.Top)
    if($loc -eq $lastSaved){continue}
    try{
      if(-not (Test-Path -LiteralPath $layoutDir)){
        [void](New-Item -ItemType Directory -Path $layoutDir -Force)
      }
      $payload=@{left=$currentRect.Left;top=$currentRect.Top} | ConvertTo-Json -Compress
      $temp=Join-Path $layoutDir ($DeviceId+'.tmp')
      Set-Content -LiteralPath $temp -Value $payload -Encoding UTF8
      Move-Item -LiteralPath $temp -Destination $layoutFile -Force
      $lastSaved=$loc
    }catch{
      # Layout persistence must never interrupt the real vendor editor.
    }
  }
  exit 0
}
throw 'EDITORHOST_WINDOW_TIMEOUT'
