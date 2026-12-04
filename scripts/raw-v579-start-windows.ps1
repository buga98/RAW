# RAW V579 — Windows local studio development launcher.
# No HTTP port 7099, SSH tunnel, JPEG preview or private token required.
# Existing Mac/remote server launcher remains separate and unchanged.
[CmdletBinding()]
param([switch]$Windowed,[switch]$DeveloperLabs,[switch]$NoNativeCover)
$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location -LiteralPath $root
if(-not (Test-Path -LiteralPath (Join-Path $root 'node_modules\electron'))){
 throw 'ELECTRON_NOT_INSTALLED: run npm ci first'
}
if(-not (Test-Path -LiteralPath (Join-Path $root '.raw-tools\vst3sdk-build\bin\Release\editorhost.exe'))){
 throw 'NATIVE_EDITORHOST_MISSING: build the VST3 SDK EditorHost before testing real vendor plugin windows'
}
$env:RAW_TEST_MODE='1'
$env:RAW_DESKTOP_BETA='0'
$env:RAW_V566_NATIVE_PILOT='1'
$env:RAW_V569_BRANDED_HOST='1'
# Clean operator workspace by default. Labs are available only with -DeveloperLabs
# AND existing Firebase verified-owner authorization in LOCAL TEST.
$env:RAW_V585_SHOW_DEVELOPER=$(if($DeveloperLabs){'1'}else{'0'})
# If a Windows DWM ghost persists, skip the separate topmost native cover.
# The RAW in-window spinner still works and all vendor editors still open.
$env:RAW_V586_NATIVE_COVER=$(if($NoNativeCover){'0'}else{'1'})
# Do not install the HTTP screenshot/SSH client in Windows local-only mode.
$env:RAW_V567_REMOTE_PILOT='0'
$env:RAW_V579_WINDOWED=$(if($Windowed){'1'}else{'0'})
Write-Host ''
Write-Host 'RAW V579 — WINDOWS NATIVE STUDIO' -ForegroundColor Cyan
Write-Host ('  Workspace: '+$root)
Write-Host '  Main RAW: maximized, Windows taskbar visible' -ForegroundColor Green
Write-Host '  Vendor VST3: original independent floating EditorHost windows' -ForegroundColor Green
Write-Host '  Remote JPEG/SSH port 7099: NOT NEEDED' -ForegroundColor Green
Write-Host ('  Developer labs: '+$(if($DeveloperLabs){'OPT-IN (owner authorization still required)'}else{'HIDDEN · studio operator mode'}))
Write-Host ('  Native loading cover: '+$(if($NoNativeCover){'OFF (DWM diagnostic)'}else{'ON'}))
Write-Host '  TEST MODE: NO REAL ANALOG AUDIO ENGINE OR TOKEN BILLING' -ForegroundColor Yellow
Write-Host ''
Write-Host 'Inside RAW: Mastering Control Room -> Original studio VST3'
Write-Host 'Choose Bettermaker, WesAudio ngBusComp, or WesAudio ngTubeComp.'
Write-Host ''
& npm.cmd start
if($LASTEXITCODE -ne 0){throw ('RAW_START_FAILED_EXIT_'+$LASTEXITCODE)}
