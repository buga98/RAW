# RAW V573 Studio readiness — safe read-only inventory of local drivers and original VST3 installations.
# Never claims soundcard I/O is valid merely because an audio device is listed.
[CmdletBinding()]
param()
$ErrorActionPreference='Stop'
$root='C:\Program Files\Common Files\VST3'
$catalog=@(
 @{ id='bettermaker';label='Bettermaker Mastering Equalizer';pattern='(?i)(bettermaker|masteringequalizer)' },
 @{ id='ngBusComp';label='WesAudio ngBusComp';pattern='(?i)(ngbuscomp|ngbus_compressor)' },
 @{ id='ngTubeComp';label='WesAudio ngTubeComp';pattern='(?i)(ngtubecomp|ngtube_comp)' }
)
$files=@()
if(Test-Path -LiteralPath $root){
  $files=@(Get-ChildItem -LiteralPath $root -Recurse -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -match '\.vst3$' } |
    Select-Object -ExpandProperty FullName)
}
$plugins=@(foreach($d in $catalog){
  $matches=@($files | Where-Object { $_ -match $d.pattern })
  [pscustomobject]@{
    device=$d.id
    label=$d.label
    originalVst3Detected=($matches.Count -gt 0)
    pluginPathCandidates=$matches
    physicalHardwareVerified=($false)
    remoteParameterProtocolVerified=($false)
  }
})
$audio=@()
try{
 $audio=@(Get-CimInstance Win32_SoundDevice -ErrorAction Stop | Select-Object -ExpandProperty Name)
}catch{}
$asio=@()
try{
 $key='HKLM:\SOFTWARE\ASIO'
 if(Test-Path -LiteralPath $key){$asio=@(Get-ChildItem -LiteralPath $key | Select-Object -ExpandProperty PSChildName)}
}catch{}
[pscustomobject]@{
 status='READ_ONLY_PREFLIGHT_NOT_AUDIO_VERIFICATION'
 detectedAt=[DateTimeOffset]::Now.ToString('o')
 vst3Root=$root
 plugins=$plugins
 windowsAudioDevices=$audio
 asioDriverNames=$asio
 requiredForAnalogPrint=@(
  'Original Bettermaker/WesAudio plugins licensed and connected to physical processors',
  'Exclusive and verified control for one session',
  'Full duplex ASIO-compatible interface on Windows Studio Host',
  'DAC output -> analog chain -> ADC input physically patched',
  'Stereo channel map and level calibration',
  'Live audio transport, latency measurement and lossless WAV return path',
  'Independent reference recording with null/level/clip checks'
 )
} | ConvertTo-Json -Depth 6
