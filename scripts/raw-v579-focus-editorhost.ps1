# RAW V579 — focus only the already-managed native EditorHost process.
# No user-supplied path, no remote access. Windows may block foreground focus.
[CmdletBinding()]
param([Parameter(Mandatory=$true)][ValidateRange(1,2147483647)][int]$TargetProcessId)
$ErrorActionPreference='Stop'
$p=Get-Process -Id $TargetProcessId -ErrorAction Stop
if($p.ProcessName -ne 'editorhost'){throw 'NOT_EDITORHOST_PROCESS'}
$p.Refresh()
$hwnd=$p.MainWindowHandle
if($hwnd -eq [IntPtr]::Zero){throw 'EDITORHOST_WINDOW_NOT_READY'}
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class RawV579FocusEditor {
  [DllImport("user32.dll")] public static extern bool ShowWindowAsync(IntPtr hwnd,int cmd);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hwnd);
}
'@
[void][RawV579FocusEditor]::ShowWindowAsync($hwnd,9)
[void][RawV579FocusEditor]::SetForegroundWindow($hwnd)
