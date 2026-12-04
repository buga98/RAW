# RAW V5.87 — Studio workflow cleanup, timeline, verified master delivery foundation, and token tests

## What exists
The existing WaveSurfer timeline is **already functional**, with a draggable selected source region and a standalone **LOCAL SOURCE REGION** WAV exporter (16/24-bit). The original Bettermaker and WesAudio vendor editors open individually as floating native Windows windows. The V5.73 studio demo wallet/session records intentionally use local simulated credits and do not charge real money.

The developer LAB navigation is hidden in normal Windows operator startup since V5.85. It is still available for authorized owner-only development via `-DeveloperLabs`; do not delete the old code because tests, workbench, remote pilot and future hardware-readback work still depend on it. The simulated digital rack remains hidden in native operator mode unless explicitly requested.

## V5.87 changes
1. Add a concise `STUDIO WORKFLOW` panel for **local Windows test mode only**, showing the actual WaveSurfer selected region, current demo-session phase/time, and simulated remaining/spent tokens.
2. Connect WaveSurfer `updateRegionInfo(region)` to `raw-source-region-change` (start/end only) and show region boundaries in the Studio panel. No upload or file bytes are sent in the event.
3. Add buttons to open the existing timeline and download the **original SOURCE** WAV selected region. Never label this file a processed analog master.
4. Keep `Download processed master` explicitly disabled. No real file exists until a trusted audio worker captures physical ADC output and attests the analog print.
5. Introduce a private **unmounted backend delivery registry**: accepts only a completed analog-verified WAV manifest, checks filename, physical path containment, byte count and SHA-256, binds an unguessable short-lived single-use download ticket to the owner/session. Re-checks file before streaming.
6. Introduce an **unmounted** HTTP delivery handler with injectable verified-user auth; it rejects unrecognized session, missing ticket, wrong owner and non-WAV output. **There is no public HTTP listener or unverified caller-to-file-path mapping.** It must be integrated with authenticated HTTPS, a job registry and actual WAV capture before release.
7. Add explicit billing preview based on existing exact integer RAW V5.31 token math, allowing **demo** mode only. No Stripe charge, token debit, Firebase write or hardware dispatch. Future production billing MUST use trusted lease, persisted idempotency, ledger and payment verification, not renderer clocks.

## Windows operator commands
Always `cd` to the RAW repo first! The previous `-NoNativeCover` PowerShell error was just caused by launching the relative script from `C:\Users\lukab`.

Close RAW and existing EditorHost processes:

```powershell
cd C:\remote-audio-workstation-v564
git status --short
if (git status --porcelain) { git stash push -u -m "RAW before V587" }
git fetch origin feature/raw-v587-studio-workflow-cleanup
git switch -c feature/raw-v587-studio-workflow-cleanup FETCH_HEAD
node --test tests/raw-v587-studio-workflow-delivery.test.cjs tests/raw-v587-billing-preview.test.mjs tests/raw-v586-loader-ghost-cleanup.test.cjs tests/raw-v585-clean-studio-repaint.test.cjs tests/raw-v584-centered-native-loader.test.cjs tests/raw-v583-unified-vst3-opening.test.cjs tests/raw-v581-bettermaker-ready-window.test.cjs tests/raw-v580-floating-editor-layout.test.cjs tests/raw-v579-fullscreen-floating-studio.test.cjs tests/raw-v566-native-pilot.test.cjs tests/raw-v573-studio-session.test.cjs
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\raw-v579-start-windows.ps1
```

If the local feature branch already exists, inspect it first; do not reset. No `git stash pop` on top of the new branch without reviewing changes.

### Operator flow
1. Upload/select an original WAV audio source on **this PC** (current local TEST mode does not send files to the studio).
2. Open **Control Room**, choose device order (demo), inspect real original vendor VST3 window.
3. Open timeline, move selected audio region; see region start/end update in `STUDIO WORKFLOW` panel.
4. Click `Download source WAV region`; receive a WAV **on the local computer** with the correct local-source-only label.
5. In demo studio session: add 20 **demo** tokens, reserve simulated slot, start/pause/end. Verify new panel's time, simulated balance and cumulative spent tokens. Confirm no real charge.
6. Click `Download processed master — not ready`: button is **disabled by design**. Do not invent analog print output.
7. If DWM dark layer persists behind plugin after loader, repeat with `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\raw-v579-start-windows.ps1 -NoNativeCover`; this only disables the extra fullscreen Windows cover, not the native VST3 or in-RAW loader.

## Required production build-out — explicit gates
1. Authorized source upload to studio with per-owner quota, encrypted transport, content sniffing, chunked resumable upload and SHA-256 on both ends; existing local selected region must become a well-defined PCM job.
2. Actual persistent studio worker, certified VST3 processor graph and/or Cubase/hardware control, ASIO channel map, sample clock/capture, master measurements and trustworthy SHA-256 capture manifest. Without it, WAV master download cannot be enabled.
3. Authenticated HTTPS delivery endpoint mounting the V5.87 handler behind verified server identity, idempotent job ownership, expiry/revocation, range/retry strategy for large files, remote connectivity and audit log. The current unmounted handler is deliberately **not an internet-ready production file service**.
4. Stripe verified webhook + immutable ledger + atomic credit reserve/debit/release, server-authoritative elapsed studio lease and crash reconciliation. Existing V5.31 wallet API and Firestore adapter are unmounted; local V5.73 demo credits are NOT real funds.
5. Background audio, rendering, plugin licensing and physical gear require end-to-end testing in the actual Windows studio.

## Validation scope
Node test files and static contracts committed. Actual user Windows application behavior, remote file delivery, audio processing and production payments remain unverified. This release intentionally does not remove legacy modules or fake any completed work.
