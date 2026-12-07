# Windows Studio: use the native Bettermaker VST3 controller, not the old V592 print-only relay.
# IMPORTANT: rotate the Studio token exposed in chat before running remote tests.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$env:RAW_V591_RELAY_URL = 'https://raw.lineaplusdev.com'
$env:RAW_V597_STUDIO_APPLY = '1'
$secret = Read-Host 'New rotated STUDIO token' -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
try { $env:RAW_V591_STUDIO_TOKEN = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
Write-Host 'RAW V599: native Bettermaker controller setter + vendor display readback. USB hardware is NOT verified.' -ForegroundColor Cyan
try { node .\raw-v597-windows-studio-receiver.cjs }
finally { Remove-Item Env:RAW_V591_STUDIO_TOKEN -ErrorAction SilentlyContinue }
