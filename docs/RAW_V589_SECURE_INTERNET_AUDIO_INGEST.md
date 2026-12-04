# RAW V5.89 — SECURE ORIGINAL AUDIO INGEST (Mac → Windows)

This is a **real streaming transport prototype**, NOT a claim that the original Bettermaker analog I/O or live listening works. It does NOT integrate into the Electron Upload button yet. CLI-to-CLI acceptance precedes UI integration.

## Why this topology

Mac (RAW CLI) ── HTTPS outbound ──> VPS Nginx (443)
                                  └─ 127.0.0.1:7089 RAW relay (disk)
Windows RAW Studio ── HTTPS outbound ──> VPS Nginx (443)
                                  └─ GET queued original WAV, verify SHA-256, save locally

There is **NO inbound port on the Windows studio**. The VPS must use a real certificate, HTTPS only. We do not open the old unauthenticated `upload-server.mjs`, and the old SSH screenshot pilot is not used for audio.

### Current pilot safety and limitations

- Independent high-entropy client and studio bearer credentials; client scoped to a manually configured test session ID; studio has a separate credential.
- One active studio and one uploaded file at a time; stream with 256 MiB upper bound, content-length, filename allowlist, SHA-256 verification before publish and after download.
- All disk paths are server-generated IDs, not user-supplied. Atomic partial-file rename; 0700 folders / 0600 files where supported.
- No audio file ever rides in the GUI/control WebSocket or URL query string.
- The relay must be bound to `127.0.0.1` behind a correctly configured TLS reverse proxy, NOT directly accessible over HTTP from the internet.
- PILOT ONLY: secret tokens and session IDs are supplied out of band by the operator. They are **not bound to Firebase Auth, real studio leases, purchases or WebSocket ownership**. Credentials must not be baked into distributable desktop binaries. NO public launch or real-user rollout.
- PILOT ONLY: memory-held job state resets on relay restart; completed/abandoned files have no managed retention/GC, resumable transfer, virus scanning, backpressure queue, transaction logs or storage quotas per user. Do not expose to untrusted users.
- The complete analog path (ASIO, Bettermaker hardware signal, monitoring, returned master) is **NOT connected**.
- Validates extension, length and integrity, but not full audio decoding/metadata, which must happen in the trusted studio worker before playback.

## 1) VPS: private relay behind HTTPS

SSH onto the VPS (operator only; do not share secrets in chat). Deploy the repository checkout into your chosen non-public folder. Generate different 48-byte random base64url tokens:

```bash
node -e 'console.log(require("node:crypto").randomBytes(48).toString("base64url"))'
node -e 'console.log(require("node:crypto").randomBytes(48).toString("base64url"))'
```

Set environment values securely (do not commit; file mode 600):

```bash
export RAW_V589_CLIENT_TOKEN='FIRST_RANDOM_VALUE'
export RAW_V589_STUDIO_TOKEN='SECOND_RANDOM_VALUE'
export RAW_V589_SESSION_ID='raw-test-studio-2026'
export RAW_V589_STORAGE_DIR='/var/lib/raw-v589-audio'
node raw-v589-secure-audio-relay.cjs
```

Nginx inside the VPS, in the **HTTPS** server block for a dedicated subdomain under your control (configure an authentic certificate and proper DNS before remote testing):

```nginx
location /v589/ {
    client_max_body_size 256m;
    proxy_request_buffering off;
    proxy_read_timeout 360s;
    proxy_send_timeout 360s;
    proxy_pass http://127.0.0.1:7089;
    proxy_set_header Host $host;
    proxy_set_header Authorization $http_authorization;
    proxy_set_header X-Forwarded-Proto https;
    proxy_set_header X-Forwarded-For $remote_addr;
}
```

Use a dedicated nginx HTTPS-only vhost, TLS 1.2+, `proxy_redirect off`, no cache and no insecure HTTP redirection of authenticated POST bodies. Restrict rate/requests at the proxy. The relay has NO port-forward or public listener; firewall should not allow TCP 7089.

## 2) Mac client: upload original audio

Install Node.js >=20 on the Mac. Put the GitHub project on Mac. Choose your actual HTTPS subdomain (not localhost). On Mac, set secret values only for the current terminal session, never hardcode in application code:

```bash
export RAW_V589_RELAY_URL='https://YOUR-PRIVATE-RAW-SUBDOMAIN'
export RAW_V589_CLIENT_TOKEN='FIRST_RANDOM_VALUE'
export RAW_V589_SESSION_ID='raw-test-studio-2026'
node raw-v589-send-audio.cjs '/Users/YOU/Music/test-song.wav'
```

Observe `jobId`, `sha256` and `size`, not an analog-processed WAV.

## 3) Windows Studio: outbound fetch into C:\RAW\studio-inbox

Install repository branch on the Windows studio (where USB Bettermaker is managed). Windows PowerShell (replace placeholders locally):

```powershell
cd C:\remote-audio-workstation-v564
$env:RAW_V589_RELAY_URL = 'https://YOUR-PRIVATE-RAW-SUBDOMAIN'
$env:RAW_V589_STUDIO_TOKEN = 'SECOND_RANDOM_VALUE'
$env:RAW_V589_SESSION_ID = 'raw-test-studio-2026'
$env:RAW_V589_STUDIO_DIR = 'C:\RAW\studio-inbox'
node .\raw-v589-studio-receive.cjs --poll
```

The Windows process makes an outbound TLS connection and saves a verified copy under `C:\RAW\studio-inbox\<jobId>-<original-name>`, then acknowledges the relay. The process does not start Bettermaker, open ASIO, or upload audio to a third party. Stop with Ctrl+C.

## 4) Validation

```bash
node --test tests/raw-v589-secure-audio-transfer.test.cjs
```

Verify SHA-256 of Mac source and Windows arrival are equal. Play the downloaded WAV **locally on Windows** only after you confirm the file format and expected track. Test a failed upload with wrong credentials and a wrong session ID; both must be rejected.

## Next engineering tasks

1. Replace manual test bearer tokens with server-validated Firebase identity, a single-studio atomic lease, short-lived scoped upload grants and studio agent machine identity.
2. Integrate secured streaming upload into RAW Client's **Upload** view (with progress/cancel) and intake status into the Windows Studio UI, rather than manual commands.
3. Add durable job state/cleanup, resumable multipart, quotas, deduplication, retries, audit, storage encryption at rest and proof of studio receipt.
4. Add independent low-latency return monitoring (WebRTC/Opus), A/D capture and original analog master delivery. Original audio upload is *not* an audio monitoring tunnel.
