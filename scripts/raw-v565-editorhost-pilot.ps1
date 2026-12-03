# RAW V5.65 — build Steinberg's genuine EditorHost sample on Windows.
# This stage runs ONLY on the local Windows studio. No remote control, no analog audio.
# It builds into .raw-tools (gitignored); no Bettermaker plugin binaries are copied or modified.
[CmdletBinding()]
param(
  [ValidateSet('Check','Setup','Build','Run')][string]$Action='Check',
  [string]$PluginPath='C:\Program Files\Common Files\VST3\Bettermaker\MasteringEqualizer.vst3',
  [switch]$AllowUnpinnedSdk
)
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
$root=Split-Path -Parent $PSScriptRoot
$toolRoot=Join-Path $root '.raw-tools'
$sdk=Join-Path $toolRoot 'vst3sdk'
$build=Join-Path $toolRoot 'vst3sdk-build'
$git='git'
function Fail([string]$message){ throw "RAW_V565: $message" }
function Find-CMake{
  $cmd=Get-Command cmake.exe -ErrorAction SilentlyContinue
  if($cmd){return $cmd.Source}
  $dirs=@(
    "${env:ProgramFiles}\CMake\bin\cmake.exe",
    "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\cmake.exe",
    "${env:ProgramFiles}\Microsoft Visual Studio\18\BuildTools\Common7\IDE\CommonExtensions\Microsoft\CMake\CMake\bin\cmake.exe",
    "${env:ProgramFiles}\Microsoft Visual Studio\18\Community\Common7\IDE\CommonExtensions\Microsoft\CMake\CMake\bin\cmake.exe",
    "${env:ProgramFiles(x86)}\Microsoft Visual Studio\2019\Community\Common7\IDE\CommonExtensions\Microsoft\CMake\CMake\bin\cmake.exe"
  )
  foreach($p in $dirs){if(Test-Path -LiteralPath $p){return $p}}
  $vswhere=Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\vswhere.exe'
  if(Test-Path -LiteralPath $vswhere){
    $matches=& $vswhere -products '*' -property installationPath
    foreach($installation in $matches){
      $p=Join-Path $installation 'Common7\IDE\CommonExtensions\Microsoft\CMake\CMake\bin\cmake.exe'
      if(Test-Path -LiteralPath $p){return $p}
    }
  }
  return $null
}
if($env:OS -ne 'Windows_NT'){Fail 'WINDOWS_STUDIO_ONLY'}
$cmake=Find-CMake
$vswhere=Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\vswhere.exe'
$toolsets=@()
if(Test-Path -LiteralPath $vswhere){
  $toolsets=@(& $vswhere -products '*' -property installationPath | Where-Object { $_ -match '(2026|18|2022)' })
}
Write-Host "RAW V565 action: $Action"
Write-Host "CMake: $(if($cmake){$cmake}else{'NOT_FOUND'})"
Write-Host "Newer Visual Studio installations: $($toolsets -join ', ')"
Write-Host "Original VST3: $(Test-Path -LiteralPath $PluginPath)"
if($Action -eq 'Check'){return}
if(-not $cmake){Fail 'CMAKE_NOT_FOUND: add the C++ CMake tools workload to VS Build Tools 2026 or install official CMake'}
if(-not (Test-Path -LiteralPath $PluginPath)){Fail 'BETTERMAKER_VST3_MISSING'}
if($toolsets.Count -eq 0){Fail 'VS_2022_OR_2026_NOT_FOUND'}
if($Action -eq 'Run'){
  $executables=@(Get-ChildItem -LiteralPath $build -Recurse -File -Filter 'editorhost.exe' -ErrorAction SilentlyContinue |
    Where-Object { $_.FullName -match '(?i)[\\/]Release[\\/]' })
  if($executables.Count -ne 1){Fail "EDITORHOST_BINARY_NOT_FOUND_OR_AMBIGUOUS ($($executables.Count)); first run -Action Build"}
  Write-Host "Opening original VST3: $PluginPath"
  Write-Host 'Close Cubase and Cantabile before using the physical Bettermaker. Test is control-only; no analog audio route.'
  & $executables[0].FullName $PluginPath
  if($LASTEXITCODE -ne 0){Fail "EDITORHOST_EXIT_$LASTEXITCODE"}
  return
}
if(-not (Test-Path -LiteralPath $sdk)){
  if($Action -eq 'Build'){Fail 'SDK_MISSING: first run -Action Setup'}
  New-Item -ItemType Directory -Force -Path $toolRoot | Out-Null
  & $git clone --recursive https://github.com/steinbergmedia/vst3sdk.git $sdk
  if($LASTEXITCODE -ne 0){Fail 'SDK_CLONE_FAILED'}
}
if($Action -eq 'Setup'){
  Write-Host 'SDK downloaded. Record SDK commit and review it before building.'
  & $git -C $sdk rev-parse HEAD
  return
}
if($Action -eq 'Build'){
  # This is intentionally a pilot using the vendor's official cross-platform editor host sample.
  # Production RAW requires its OWN authenticated native host service and remote-surface client.
  if(-not (Test-Path -LiteralPath $build)){New-Item -ItemType Directory -Force -Path $build | Out-Null}
  & $cmake -S $sdk -B $build -G 'Visual Studio 18 2026' -A x64 -DSMTG_CREATE_PLUGIN_LINK=OFF -DSMTG_ENABLE_VST3_HOSTING_EXAMPLES=ON -DSMTG_ENABLE_VST3_PLUGIN_EXAMPLES=OFF -DSMTG_ADD_VST3_UTILITIES=OFF
  if($LASTEXITCODE -ne 0){Fail 'CMAKE_CONFIGURE_FAILED'}
  & $cmake --build $build --config Release --target editorhost
  if($LASTEXITCODE -ne 0){Fail 'EDITORHOST_BUILD_FAILED'}
  Write-Host 'Build completed. Close Cubase/Cantabile and run with -Action Run to test vendor GUI.'
}
