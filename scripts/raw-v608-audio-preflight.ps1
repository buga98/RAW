# RAW V608 — read-only preflight for a future analog loopback test.
# No playback, capture, device opening, USB writes or token handling.
$ErrorActionPreference = 'Stop'
Write-Host 'RAW V608 ANALOG LOOP PREFLIGHT (READ ONLY)' -ForegroundColor Cyan
Write-Host ('Windows: ' + [Environment]::OSVersion.VersionString)
Write-Host ('Computer: ' + $env:COMPUTERNAME)
Write-Host '--- AUDIO DEVICES (Windows PnP) ---'
Get-CimInstance Win32_PnPEntity | Where-Object {
  $_.PNPClass -eq 'AudioEndpoint' -or $_.PNPClass -eq 'MEDIA'
} | Select-Object Name, PNPClass, Status | Format-Table -AutoSize
Write-Host '--- AUDIO DRIVER DETAILS ---'
Get-CimInstance Win32_SoundDevice | Select-Object Name, Manufacturer, Status, DeviceID | Format-List
Write-Host '--- FFMPEG / FFPROBE ---'
foreach ($name in @('ffmpeg', 'ffprobe')) {
  $cmd = Get-Command $name -ErrorAction SilentlyContinue
  if ($cmd) {
    Write-Host ($name + ': ' + $cmd.Source)
    & $cmd.Source -version | Select-Object -First 1
  } else {
    Write-Host ($name + ': NOT INSTALLED')
  }
}
Write-Host '--- ASIO WARNING ---'
Write-Host 'Windows device enumeration does NOT prove ASIO availability, full duplex, or physical loopback.'
Write-Host 'Use the audio interface vendor control panel and an ASIO-capable capture host for the real test.'
Write-Host '--- STUDIO INBOX ---'
$inbox = if ($env:RAW_V589_STUDIO_DIR) { $env:RAW_V589_STUDIO_DIR } else { 'C:\RAW\studio-inbox' }
Write-Host ('Target: ' + $inbox)
if (Test-Path -LiteralPath $inbox) {
  Get-ChildItem -LiteralPath $inbox -File | Select-Object -Last 8 Name, Length, LastWriteTime | Format-Table -AutoSize
} else { Write-Host 'Inbox does not exist yet.' }
Write-Host '--- FREE SPACE ---'
Get-PSDrive -Name C | Select-Object Name, @{Name='FreeGB';Expression={[math]::Round($_.Free/1GB,2)}} | Format-Table
Write-Host '--- NEXT STEP ---'
Write-Host 'Choose audio interface model, dedicated analog output pair and analog input pair.'
Write-Host 'Do not connect amplifier/speakers to unknown line routing or start playback at full level.'
