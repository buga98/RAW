# RAW V5.90 — EXCLUSIVE STUDIO LEASE + FIREBASE-GATED AUDIO TRANSFER

## Production architecture decision

**ONE USER reserves the ENTIRE physical studio, including Bettermaker, ngBusComp, ngTubeComp.** The player may control any device during that exclusive reservation. The cloud lease is the only authority; an arbitrary UUID, file name or client-provided UID is never sufficient.

Security topology:

```text
Mac RAW Electron
  │  signed-in Firebase Auth ID token, active session runId
  │  (native main process chooses local audio file, never renderer file path)
  ├─ HTTPS POST /v590/grants ───────────────────┐
  │  VPS trusted Firebase Admin (verify signature, expiry, revocation,
  │  project audience and email verification)
  │   └─ trusted Firestore rawStudioLeasesV533/<studioId>:
  │       status=active, ownerUid, runId, epoch
  │       └─ issue random 48-byte short-lived token (180s)
  ├─ HTTPS POST /v589/upload (capability + session ID + SHA256)
  │   └─ VPS localhost-only relay, temporary disk streaming
  │
Windows RAW Studio (outbound TLS ONLY)
  ├─ HTTPS GET /v589/jobs (separate studio machine credential)
  ├─ HTTPS GET /v589/jobs/:id/audio
  └─ HTTPS POST /v589/jobs/:id/ack (after verified WAV saved)
```

All requests check the CURRENT authoritative studio lease. Grants are bound to ownerUid, sessionId and fencing epoch, so changing lease epoch or ending a lease invalidates older tokens without waiting for expiry. The grant's secret is stored hashed in memory. Issued client token is returned ONCE in the grant response.

### Already implemented
- V533 server-only Firestore transaction lease: acquire only from idle, epoch fencing; release requires trusted physical STOP/ACK. See `raw-v533-studio-lease.mjs`.
- V590 Firebase Admin adapter maps the V533 authoritative `runId` to audio `sessionId`.
- V590 short-lived grants require verified owner and a live, unchanged lease epoch, not just possession of UUID.
- Grant issue HTTP route, short-lived lease-scoped token, protected WAV upload, studio-only job listing/stream/ACK. Recheck lease after upload before publishing.
- RAW native Electron main-process OS picker, fixed HTTPS endpoint, safe IPC and visible opt-in pilot button in Control Room.
- Windows Studio outbound-only receiving process can follow CURRENT live session after lease changes using `RAW_V590_FOLLOW_LIVE_LEASE=1`.
- Repeated audio uploads after studio ACK. New authorized lease can reclaim stale file (pilot cleanup).
- Windows/Linux automated end-to-end WAV/hash/authorization tests.

### Not yet implemented / NO public rollout
1. The existing RAW V573 local demo session is **NOT** a trusted V533 Firestore lease. Its `test-...` ID cannot authorize a production WAV upload. Connect real session reservation UI to V533 server-side lease API before this feature becomes usable by paying users.
2. Firebase Admin is not currently a production deployment dependency in the desktop repo. Install it **only on trusted VPS backend** and pin its version/lockfile in the backend deployment. Missing Admin SDK fails closed.
3. Firebase Auth prevents duplicate account IDs but **does not enforce one human = one registration**. Trial-credit anti-abuse needs server-only issuance, device/behavior velocity, rate limiting, risk controls and ledger.
4. V590 short-lived grants live in VPS memory; restarting loses them. Upload jobs likewise need durable persistent DB, secure object storage, lifecycle GC, quotas, resume, audits, expiry and rate limiting before real users.
5. The separate Windows Studio credential is manually provisioned, not machine attestation or mTLS; rotate/protect it, and implement machine identity for production.
6. RAW V590 transfers ORIGINAL AUDIO ONLY. No verified ASIO analog pass, Bettermaker processed signal, WebRTC return monitoring, or captured master delivery.
7. Actual device control over USB may be tested in the local setup, but this code does not test physical hardware.
8. No billing claims. Cloud wallet/lease billing integration is a separate trusted server task.

## Local automated tests (no physical studio needed)

```powershell
cd C:\remote-audio-workstation-v564
git fetch origin feature/raw-v590-session-bound-audio-access
git switch -c feature/raw-v590-session-bound-audio-access FETCH_HEAD
node --test tests/raw-v590-lease-bound-transfer.test.cjs tests/raw-v590-electron-secure-upload.test.cjs tests/raw-v589-secure-audio-transfer.test.cjs
```

Tests include fake Firebase verification and mock trusted lease reader by design; do not treat them as physical/cloud acceptance.

## Trusted VPS configuration (after Firestore lease API exists)

Use a **dedicated VPS service and dedicated HTTPS subdomain** with a valid TLS certificate. The service must start as a non-root OS user and have a private upload folder; Never put Firebase service account keys or the studio credential in Git, client app, Nginx URL or logs.

- `RAW_V590_FIREBASE_PROJECT=remoteaudioworkstation` (verify the intended project)
- `RAW_V590_STUDIO_ID=<the actual provisioned V533 studio document ID>`
- `RAW_V590_STUDIO_TOKEN=<48+ random bytes encoded base64url>`
- `RAW_V590_STORAGE_DIR=/var/lib/raw-v590-audio`
- `GOOGLE_APPLICATION_CREDENTIALS=<private server-only credentials path>` or workload identity where available

On the trusted VPS, install and pin a compatible `firebase-admin` version in the **server deployment**, not in the distributed RAW desktop. Start:
```bash
node raw-v590-lease-audio-server.cjs
```
Server listens ONLY on 127.0.0.1:7090. Put HTTPS nginx in front of BOTH `/v590/` and `/v589/` paths, proxying to 127.0.0.1:7090 (same authentication process). Do NOT publish port 7090, do NOT reuse unauthenticated `upload-server.mjs` and do NOT expose the older V589 token-only service as production.

Recommended nginx settings: HTTPS only, strong TLS, body size at most 256MiB, `proxy_request_buffering off`, no cache, `proxy_set_header Authorization $http_authorization`, appropriate upload/read timeouts, rate limits, secure HTTP headers. Restrict HTTP access and web origins; Electron native main process calls HTTPS without browser CORS.

## Opt-in Mac / Windows client, only after real cloud lease is provisioned

The client requires a signed-in verified Firebase user, `activeSessionId` matching the V533 lease `runId`, and the studio held by that user:

```bash
export RAW_V590_AUDIO_UPLOAD_PILOT=1
export RAW_V590_RELAY_URL=https://YOUR-DOMAIN
# Launch RAW Mac Electron from this same environment
```

Control Room has **SECURE UPLOAD TO STUDIO (PILOT)**. The OS native picker chooses the audio file. Electron obtains a short-lived grant from the VPS with the logged-in user's Firebase ID token, then streams original audio. No credential is hardcoded in the client. A local demo reservation without a real Firestore lease **must fail**, by design.

Windows Studio:

```powershell
$env:RAW_V589_RELAY_URL = 'https://YOUR-DOMAIN'
$env:RAW_V590_STUDIO_TOKEN = '<same private server-provisioned studio token>'
$env:RAW_V590_FOLLOW_LIVE_LEASE = '1'
$env:RAW_V589_STUDIO_DIR = 'C:\RAW\studio-inbox'
node .\raw-v589-studio-receive.cjs --poll
```

Use a secret provisioning mechanism for the Windows credential, not an installer constant; the above environment example is PILOT only. Windows initiates its own outbound HTTPS connection — no inbound Windows port or tunnel required.

## Next real production milestones

1. **Cloud controller**: activate V533 trusted Firestore lease transaction, one studio, one session; user-scoped API; resume/end and physical STOP ACK; no renderer authority.
2. **Desktop end-to-end**: integrate upload choice with existing RAW file selection (no second file picker), status/progress/cancel, automatic studio intake and user-visible verifiable SHA.
3. **Studio audio engine**: standalone ASIO full-duplex stereo audio through real interface and Bettermaker; physically measured A/B bypass/engage, click-free safety, sample-rate negotiation, calibrated levels and watchdog.
4. **Return monitoring**: low-latency WebRTC/SRTP from AFTER analog A/D to Mac headphones; audio must NOT be falsely played from the Mac source when claiming analog.
5. **Master capture**: separate lossless physical A/D capture, checksum manifest, verified download via HTTPS and retained recovery.
6. **Billing**: atomic server-side token ledger and billable start only with attested physical processing; end/interrupt proof and stop on funding loss; one-time trial token issuance.
