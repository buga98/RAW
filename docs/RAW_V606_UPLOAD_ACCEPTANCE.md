# RAW V606 — PRIVATE TEST: client original WAV/MP3 to Windows Studio

This is **original-file upload only**. The previously proven V602 Bettermaker control relay remains separate and unchanged. Not production-ready, no real-time monitoring or analog print. Do not expose this pilot to strangers or reuse customer authentication secrets.

## Architecture

RAW V606 Windows Client native file picker -> HTTPS `/v589/upload` -> private localhost 7089 relay on Contabo VPS -> Windows Studio outbound GET `/v589/jobs` -> SHA-256 verified file in Windows Studio inbox -> ACK.

File limit 256 MiB. Allowed extensions WAV, WAVE, AIFF, AIF, MP3; this pilot enforces extension and hashes bytes, but does NOT fully decode or audio-validate the payload yet.

## VPS — dedicated private pilot endpoint, NOT your existing V591/V602 parameter relay

1. Deploy these repository scripts in a private folder (not public_html): `raw-v589-secure-audio-relay.cjs`. Node >=20.
2. Generate TWO DIFFERENT high-entropy 48-byte base64url tokens, one for **audio client** and one for **audio Studio**. Never reuse V591 tokens.
3. Set private server environment variables: `RAW_V589_CLIENT_TOKEN`, `RAW_V589_STUDIO_TOKEN`, `RAW_V589_SESSION_ID=raw-pilot-studio-2026`, and `RAW_V589_STORAGE_DIR=/var/lib/raw-v589-audio`; protect credential file mode 600.
4. Start `node raw-v589-secure-audio-relay.cjs` as a dedicated unprivileged user, via systemd, with localhost-only 127.0.0.1:7089.
5. Add **only** HTTPS Nginx route `/v589/` in the existing valid RAW TLS server. Proxy to `http://127.0.0.1:7089`; preserve Authorization header; enforce `client_max_body_size 256m`, `proxy_request_buffering off`, timeout >=360s. Keep 7089 closed in UFW. Do NOT overwrite V591 routes or expose secrets in public logs. Validate nginx -t and reload safely.
6. Verify that unauthenticated GET `https://raw.lineaplusdev.com/v589/jobs` returns **401 Unauthorized**, not 200, 404, or a redirect. Do not place tokens in URL or shared logs.

## Windows Studio (keep V602 running in its existing shell)

Extract `RAW-V606-Studio-Audio-Intake.zip` into `C:\\RAW-Studio-Audio-V606`. Start another PowerShell window:

```powershell
cd C:\RAW-Studio-Audio-V606
$env:RAW_V589_RELAY_URL = 'https://raw.lineaplusdev.com'
$env:RAW_V589_SESSION_ID = 'raw-pilot-studio-2026'
$env:RAW_V589_STUDIO_DIR = 'C:\RAW\studio-inbox'
$secure = Read-Host 'AUDIO STUDIO token (not V602 token)' -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try { $env:RAW_V589_STUDIO_TOKEN = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
try { node .\raw-v589-studio-receive.cjs --poll }
finally { Remove-Item Env:RAW_V589_STUDIO_TOKEN -ErrorAction SilentlyContinue }
```

## Windows Client V606: start the installer app with pilot variables

Install V606 client alongside V605; retain V605 as fallback. Launch V606 from **the same PowerShell process** with:

```powershell
$env:RAW_V606_PRIVATE_AUDIO_PILOT = '1'
$env:RAW_V589_RELAY_URL = 'https://raw.lineaplusdev.com'
$env:RAW_V589_SESSION_ID = 'raw-pilot-studio-2026'
$secure = Read-Host 'AUDIO CLIENT token (not V591 token)' -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try { $env:RAW_V589_CLIENT_TOKEN = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
# Locate and start the installed RAW Studio V606.exe under $env:LOCALAPPDATA\Programs.
# The token stays in this process environment; do not save it to an ordinary shortcut.
```

After login with the existing V591 client token, open **Upload**. Use **Odaberi WAV/MP3 i pošalji u Studio**. This sends a real file via the native picker; the legacy drag-and-drop area is still local demo and NOT proof of VPS upload.

Success on client means VPS accepted and hashed it; Windows Studio console must then show `RAW studio received verified audio:` and an inbox file. Compare the SHA-256 from the client confirmation against `Get-FileHash <StudioPath> -Algorithm SHA256`. Both values must match. Also compare decoded duration/sample rate/channels and audition the ORIGINAL safely at low monitor level before hardware routing.

## Negative acceptance

- Wrong client token -> reject.
- Wrong session -> reject.
- Oversized file >256 MiB -> reject.
- Broken/partial transfer -> no completed Studio file.
- No active Studio receiver -> upload may be pending; do not show 'arrived in studio' until ACK.
- Restart relay during transfer -> client receives error; no fake success.
- Second upload before Studio ACK -> reject with JOB_ALREADY_EXISTS.

## Future production changes

Swap pilot static tokens for the V590 Firebase-signed, active single-studio lease and short-lived scoped grant. Add durable job list, GC, quotas, resume, explicit user ownership, full audio decode/format verification, processing engine, return monitoring and master download. No app UI should say 'processed master' without actual AD-captured content and matching checksum.
