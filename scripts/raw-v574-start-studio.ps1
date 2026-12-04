# RAW V574 studio bootstrap — private Windows LOCAL TEST only.
# Run from a PowerShell console. Opens independent RAW and studio-server windows.
# No auth token is written to disk; no changes to Windows firewall/router.
[CmdletBinding()]
param(
 [switch]$LegacyScreenCapture,
 [switch]$SkipPluginCrop
)
$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '..')).Path
if(-not (Test-Path (Join-Path $root 'node_modules\electron'))){
 throw 'ELECTRON_NOT_INSTALLED: run npm ci from the RAW project first'
}
if(-not (Test-Path (Join-Path $root '.raw-tools\vst3sdk-build\bin\Release\editorhost.exe'))){
 throw 'ORIGINAL_NATIVE_EDITORHOST_MISSING: build the V565 editorhost first'
}
$busy=Get-NetTCPConnection -LocalAddress '127.0.0.1' -LocalPort 7099 -State Listen -ErrorAction SilentlyContinue
if($busy){throw 'STUDIO_PORT_7099_ALREADY_IN_USE: stop old RAW Studio Server, or keep using the old one'}
$bytes=New-Object byte[] 32
$rng=[Security.Cryptography.RandomNumberGenerator]::Create()
try{$rng.GetBytes($bytes)}finally{$rng.Dispose()}
$env:RAW_V567_TOKEN=([Convert]::ToBase64String($bytes)).TrimEnd('=').Replace('+','-').Replace('/','_')
$env:RAW_TEST_MODE='1'
$env:RAW_DESKTOP_BETA='0'
$env:RAW_V566_NATIVE_PILOT='1'
$env:RAW_V569_BRANDED_HOST='1'
$env:RAW_V567_REMOTE_PILOT='1'
$env:RAW_V568_PERSISTENT_WORKER='1'
$env:RAW_V572_PLUGIN_CHILD_CROP=$(if($SkipPluginCrop){'0'}else{'1'})
$env:RAW_V572_WINDOW_CAPTURE=$(if($LegacyScreenCapture){'0'}else{'1'})
Write-Host ''
Write-Host 'RAW STUDIO PRIVATE TEST STARTUP' -ForegroundColor Cyan
Write-Host ('  Workspace: '+$root)
Write-Host ('  Capture: '+$env:RAW_V572_WINDOW_CAPTURE+', crop: '+$env:RAW_V572_PLUGIN_CHILD_CROP)
Write-Host '  Token must be copied to YOUR Mac privately; never share in chats.'
Write-Host ('  TOKEN: '+$env:RAW_V567_TOKEN) -ForegroundColor Yellow
Write-Host ''
Write-Host 'Opening two independent PowerShell windows: RAW Studio app and Native Studio Server.'
Start-Process powershell.exe -WorkingDirectory $root -ArgumentList @(
 '-NoExit','-NoProfile','-ExecutionPolicy','Bypass','-Command','node .\raw-v567-studio-server.cjs'
)
Start-Sleep -Milliseconds 400
Start-Process powershell.exe -WorkingDirectory $root -ArgumentList @(
 '-NoExit','-NoProfile','-ExecutionPolicy','Bypass','-Command','npm start'
)
Write-Host 'NEXT: Windows RAW menu > RAW Native VST3 Pilot > Open Original Bettermaker.'
Write-Host 'WesAudio preview menu entries appear if corresponding original VST3 is installed.'
Write-Host 'Mac must connect through SSH 7099 and use the exact same NEW token.'
Write-Host 'If video shows black: restart studio with -LegacyScreenCapture -SkipPluginCrop.'
