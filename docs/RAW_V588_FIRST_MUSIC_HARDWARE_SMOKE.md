# RAW V5.88 — TODAY: first verified WAV + Bettermaker hardware test

## What was broken
In the native Windows studio, the original WaveSurfer timeline was nested under `#pluginHost` with the virtual rack. Native-studio mode hides the virtual rack, so the timeline was hidden too. V5.87 showed only a small status panel, NOT the actual waveform.

## Fix
`index.html` now mounts `#rawV588TimelineHost` as a sibling of `#pluginHost`. Existing WaveSurfer waveform/transport is MOVED out of the hidden rack (not copied into a second player), or created as a standalone timeline if no rack/session exists. The new timeline has an OPEN AUDIO file picker, WAV/AIFF/MP3 local preview, play/pause, stop, ±5 sec seek, zoom, draggable region, and source-region WAV export. Local studio playback never starts the old unverified billing timer. Test mode only; hardware/output still unverified.

## Minimum Windows validation
Close RAW and EditorHost windows first.

```powershell
cd C:\remote-audio-workstation-v564
git status --short
if (git status --porcelain) { git stash push -u -m "RAW before V588" }
git fetch origin feature/raw-v588-visible-control-room-timeline
git switch -c feature/raw-v588-visible-control-room-timeline FETCH_HEAD
node --test tests/raw-v588-visible-control-room-timeline.test.cjs tests/raw-v587-studio-workflow-delivery.test.cjs tests/raw-v587-billing-preview.test.mjs tests/raw-v573-studio-session.test.cjs
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\raw-v579-start-windows.ps1
```

Navigate to Control Room; **the STUDIO TIMELINE should be visible under the rack/editor controls**, including with no chain selected. Choose OPEN AUDIO and select a short WAV. Observe waveform, playhead, local audio playback, selectable region and export to your PC. This is a local preview; sound isn't routed through an original analog processor.

## First measurable signal to test today

Generate a cautious -18 dBFS 12-second stereo stimulus (100 Hz / 1 kHz / 6 kHz portions):

```powershell
cd C:\remote-audio-workstation-v564
node .\scripts\raw-v588-audio-smoke.mjs generate
```

The generated file `RAW_FIRST_AUDIO_TEST_48K_STEREO.wav` is suitable for testing local transport and a carefully level-checked DAW analog loop. It is not a mastering-quality source; for musical listening use a regular familiar track instead.

### Test A — ORIGINAL Bettermaker control over USB, no analog audio assumptions
1. Bettermaker hardware must be physically powered ON and connected to the studio Windows PC by a proper USB data cable.
2. Open ORIGINAL Bettermaker VST3 via RAW and click `Click to connect` / device connect (if shown).
3. On its original GUI change EQ1 frequency, gain, engage/bypass; watch the physical Bettermaker display/LEDs and controls change. Turn the physical encoder and watch the original VST3 GUI update.
4. Save timestamped photographs or short video of BOTH directions. If physical device doesn't react, **USB hardware control is not verified**; don't claim success because the GUI graph moves.
5. Check Device Manager for presence of the Bettermaker HID, but note the HID may have a generic name. Close duplicate vendor plugin instances in Cubase if they compete for the same USB device.

### Test B — genuine analog audio path, requires an interface
The Mastering Equalizer's dedicated USB plug-in transfers **control, not audio**. A virtual audio cable cannot stand in for physical D/A and A/D converters or XLR cables.

Required:
- Stereo audio interface with TWO independent analog line outputs and TWO independent analog line inputs, with compatible levels and proper balanced cables.
- Actual Bettermaker physical analog INPUT L/R and OUTPUT L/R available, USB for software control.
- Windows Cubase on the studio machine (or another DAW with external FX and real-time capture).

Wiring:
```
Original WAV in Cubase → interface analog OUT 3/4 (or spare stereo pair)
→ Bettermaker physical INPUT L/R → analog EQ → Bettermaker OUTPUT L/R
→ interface analog LINE IN 1/2 (or spare stereo pair) → Cubase record input → captured WAV
```

Do not feed interface speaker/monitor outs into mic inputs without checking gain, phantom-power status and electrical levels. Start with low monitored send volume and avoid feedback; NEVER route recorded input back into the same outgoing hardware send. USB alone never produces this return audio.

In Cubase Pro, Audio Connections > External FX can configure the physical send/return and compensate latency; set correct output/input buses. Use **real-time** mixdown or record the return to a separate stereo track; do not do an offline fast export. Capture three passes with identical settings:
- A: Bettermaker BYPASS
- B: Bettermaker ENGAGED with a significant, non-clipping EQ change (e.g. +3 dB at 1 kHz)
- C: BYPASS again.

Analyse test WAV files:
```powershell
node .\scripts\raw-v588-audio-smoke.mjs compare .\RAW_FIRST_AUDIO_TEST_48K_STEREO.wav .\captured_B.wav
```

The test prints sample rate, frames, RMS, peak, clipping and SHA-256 for both. DIFFERENT hashes do **not** prove hardware effects — interface latency, A/D conversion and dither also change samples. The valid test is an audibly and measurably repeatable A–B–A level/frequency change, ideally null/transfer-frequency measurement after delay alignment.

### Test C — only if the physical interface is unavailable
- Use local WAV preview in RAW and optionally a virtual loopback device (VB-CABLE/ASIO routing) for the digital app-to-app transport only.
- Record returned digital source and check transport and upload/download logic.
- Do NOT call this an analog hardware or Bettermaker DSP test. Plug-in GUI moves without physical USB/HID feedback do not prove actual device control.

## BLOCKERS before actual production
1. Current original EditorHost in RAW opens **one** original VST3 editor at a time. It does NOT run 3 simultaneous real audio processes.
2. RAW has no worker bound to the hardware audio I/O signal path or automatic analog print. A real, captured WAV can today be made **manually in Cubase**, not automatically through RAW's unmounted master-delivery backend.
3. V5.87 server master delivery is still an unmounted, test-only authenticated adapter; requires a trusted job service, storage, cross-machine upload and actual capture attestation.
4. Demo tokens cannot deduct real money. Production needs server-side timed leases and an atomic ledger before billing activation.
5. Windows native VST3 and audio interface acceptance are required; CI checks timeline and test tools only.
