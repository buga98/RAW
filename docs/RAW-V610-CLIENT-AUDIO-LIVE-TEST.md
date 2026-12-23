# RAW V610 — Client audio output preferences & live monitor receiver

## Scope and compatibility

Additive on top of RAW V609. Existing original Bettermaker VST3 on Mac V607, Windows V602, and V597 relay are UNCHANGED. This revision does not alter physical USB control, reservation, audio upload, analog capture or billing.

### Newly implemented

- A new **Postavke zvuka** user screen: enumerates available `audiooutput` devices through Chromium `navigator.mediaDevices.enumerateDevices`, defaults to the OS output.
- Optional browser/system output chooser if Chromium exposes `selectAudioOutput`; selected output is applied with `HTMLMediaElement.setSinkId`.
- One short, low-level 440 Hz local test tone to verify the chosen client speaker/headphone output. Requires explicit click; **not** audio from Bettermaker. Does NOT request microphone permission.
- Device list refresh and `devicechange` handling. When a chosen device disappears, returns to OS default.
- A dedicated receive-only WebRTC monitor module. It produces one audio-only offer, waits for complete ICE gathering, accepts only validated SDP answer through trusted Electron IPC, and routes the received MediaStream through the selected output. Audio stream automatically stops on page close or user stop.
- Separate disabled-by-default IPC signaling with dedicated `RAW_V610_LIVE_CLIENT_TOKEN`. It never exposes token to renderer and never reuses `RAW_V591_CLIENT_TOKEN` or `RAW_V591_STUDIO_TOKEN`.

### Still missing before real live monitoring

1. Windows ASIO input capture from Duet 3 return L/R from physically connected Bettermaker, with safe clock/channel/levels.
2. Dedicated authenticated WebRTC offer/answer service at `/v610/live/offer` and publisher on Windows Studio; production STUN/TURN configuration, session binding, audio source verification and reconnection handling.
3. Dedicated audio sender, bandwidth adaptation, latency/jitter telemetry, 2-channel fidelity checks and safe start/stop.
4. Integration with actual studio reservation/lease and production tokens. Ensure only the studio owner can listen; revocation immediately stops audio.

**DO NOT enable `RAW_V610_LIVE_PILOT` until the service and physical capture have been implemented and verified.** With the default disabled mode, RAW displays a clear explanation and the Live button is disabled. A completed signaling exchange alone is not proof of analog audio.

## Evening test plan — client audio output

1. Check out `feature/raw-v610-audio-output-live-monitor`. Install/test the packaged Mac build after obtaining a verified artifact; existing V607 app will not update itself.
2. Log in normally; open **Postavke zvuka**.
3. Select the default MacBook output. Lower listening volume. Click **Testiraj zvuk**; a quiet short tone should play.
4. Connect an external USB interface or headphones; **Osvježi uređaje**; choose an available audio output and retest. Browser/device permission may hide names; use **Odaberi drugi izlaz…** if supported, otherwise use default OS output.
5. Unplug the device; confirm fallback to OS default. Live button should remain disabled with an explanation.
6. Verify **Mastering → Pokreni Bettermaker** still controls the physical hardware via V597 relay. Never paste relay tokens into screenshots or logs.

## Windows Studio hardware test (separate)

Apogee Duet 3 Windows ASIO driver must be configured using vendor documentation. Physical line out L/R to Bettermaker input L/R, Bettermaker out L/R back to Duet line input 1/2. Keep phantom power off. Begin at a safe level; avoid routing captured inputs directly back into outputs to prevent feedback. Verify full-duplex capture via local ASIO host before integrating RAW.

## Security / design notes

- Audio outputs are chosen **locally by the client**. Studio Apogee I/O is configured separately. RAW users do NOT need professional ASIO hardware.
- Existing app audio players are not automatically rerouted: selection applies to **V610 live preview** and **V610 test tone**. Future unified output policy can reuse this service.
- WebRTC offer/answer HTTP contract is a future extension of the VPS, not currently deployed. The signaling module only accepts a preconfigured HTTPS URI ending in `/v610/live/offer`, a dedicated 43–256 character token and audio-only SDP; it has 15 s timeout, size limits and no redirect.
- No microphone input access is required or requested.
- No production installer has been verified by manual installation as part of this source change.
- Roll back by switching to `feature/raw-v609-simple-control-room` and rebuilding. No changes were made to V602/V597 code or running VPS services.
