# RAW V608 — physical audio loop pilot (preparation only)

## Verified and unverified

Verified from preceding manual tests: Mac original Bettermaker editor opens, enumerates 87 vendor parameters, emits RAW_V595_EDIT, and user observed physical Bettermaker controls changing via Mac → VPS → Windows V602. This is control-plane proof, not audio processing proof.

Existing upload lane: V589 POST /v589/upload (authenticated client token and session), GET /v589/jobs and /v589/jobs/:id/audio (Windows studio token), ACK after SHA-256 verification. 256 MiB maximum. Windows receiver `raw-v589-studio-receive.cjs --poll` writes to `RAW_V589_STUDIO_DIR`. The current Mac V607 startup does not enable V606 private audio upload: `RAW_V606_PRIVATE_AUDIO_PILOT` defaults off and must be configured separately. Upload is one-way only.

Not yet implemented: verified ASIO full-duplex D/A+A/D engine, exact latency calibration, analog bounce capture, return-file relay, Mac playback/export, durable job lifecycle and production session security.

## Physical path

Mac WAV → HTTPS VPS private upload → Windows verified studio inbox → native ASIO output 1/2 → interface line output (analog) → Bettermaker line input → Bettermaker line output → interface line input 1/2 (analog) → ASIO recording → Windows processed WAV → private authenticated HTTPS return job → Mac preview and export.

An interface with at least two independent balanced line outputs and two balanced line inputs, vendor-supported full-duplex ASIO drivers, and compatible analog I/O is required. Do not select or assume sample rate, connector, nominal levels or device model until hardware is chosen. Keep monitoring feedback loops disabled. Do not connect outputs to microphone inputs with phantom power. Start with low safe levels; verify signal peaks and clipping.

## Gate A — transport only, no hardware

1. On Mac send one small authorized stereo PCM WAV (e.g. 44.1/48 kHz, 24-bit) using separate V589 private audio credentials. Do not paste credentials to chat or logs.
2. On Windows run V589 `--poll` alongside V602 parameter receiver. Verify downloaded byte count and SHA-256 match original.
3. Ensure the actual RAW Mac UI exposes upload; it currently may not unless opt-in settings are enabled. Do NOT equate successful upload with mastered audio.

## Gate B — audio interface discovery

1. Run `powershell -ExecutionPolicy Bypass -File .\scripts\raw-v608-audio-preflight.ps1` from cloned repository on Windows Studio.
2. Record interface manufacturer, model, ASIO driver version, selectable sample rates, buffer sizes and physical I/O channels. This script is read-only and does not prove ASIO.
3. Install vendor ASIO driver (if supported). Select a dedicated analog output pair and dedicated analog input pair; document exact cable routing.

## Gate C — local Windows analog bounce

1. Before integrating RAW, run one stereo tone/sweep through the physical interface → Bettermaker → interface path with a trusted ASIO-capable host.
2. Ensure sample rate and clock source match; measure round-trip latency with a sync marker, compensate for latency without trimming user audio, account for tails.
3. Record one full-length WAV; compare input/output timing, RMS/peak, channel order, clipped samples and silence.
4. Save full dry reference and wet capture. With EQ bypass, compare signal path; with moderate engaged EQ, check audible/frequency-dependent difference; distinguish touchscreen redraw from actual analog filtering.
5. Stop and report if clipping, feedback, channel swaps, disconnected cables or clock drift occurs.

## Gate D — RAW Studio capture

Implement an explicitly configured ASIO backend; no guessing device names or silently falling back to default Windows speakers/microphone. Preflight format and create job with unique session-bound identifier. One exclusive full-studio lease per analog job. Validate maximum input size and allowed PCM format. Spawn one input-to-output capture task. On failure release device, remove temporary files, do not publish output. Emit machine-readable status and verified output SHA-256.

## Gate E — return channel, preview and export

Build a separate authenticated processed-audio return endpoint (do not reuse V589 upload role indiscriminately). Enforce session/job ownership, file limits, SHA-256 integrity, retention and deletion. On Mac fetch the processed WAV into private app storage, play the same file the export will save, and support native Save As without exposing studio path or credentials.

## Gate F — release safeguards

Rotate any tokens exposed during testing. Add revocable per-session access instead of permanent shared pilot credentials, loss-of-connection cleanup, bounded processing timers, structured logs with no secrets, and tests for studio lease revocation, short files, failures, retries, clipping and mismatched formats.

### Explicit completion criteria

PASS only when the Mac client's source WAV reaches the Windows inbox with matching hash; audio audibly/measureably passes through the *physical* Bettermaker loop; captured WAV is returned to the same authenticated client; the client previews and exports the same output; and every step succeeds or fails with specific verifiable diagnostics. No part of this document asserts that the analog audio path is already running.
