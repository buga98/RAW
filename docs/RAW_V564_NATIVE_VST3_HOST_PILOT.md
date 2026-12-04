# RAW V5.64 — original VST3 host pilot (Windows studio + Mac RAW client)

Status: **architecture and safe preflight only**. Native VST3 hosting, original editor streaming and remote input forwarding are **not implemented yet**. Do not mark the native path as working until confirmed on the physical hardware.

## Verified baseline (2026-12-03)
- Original installed Bettermaker plugins on Windows:
  - `C:\Program Files\Common Files\VST3\Bettermaker\MasteringEqualizer.vst3`
  - `C:\Program Files\Steinberg\VstPlugins\bettermaker\MasteringEqualizer.dll`
- Original VST3 loads successfully in Cantabile Lite 4, with **bidirectional control of the physical Bettermaker over USB**. Verified by operator.
- Previously tested Mac RAW -> SSH localhost tunnel -> V563 Verified Bridge -> Cubase original VST -> physical Bettermaker, with a successful physical change. This path remains available, **not** to be deleted.
- Apogee Duet 3 belongs to colleague; not physically available at this stage. No analog audio-through-hardware test yet.

## Target implementation
1. Windows process `raw-vst3-host.exe`: load **locally installed, genuine** Bettermaker VST3 using an appropriate native VST3 host implementation/SDK. No executable/dynamic-library loading from renderer paths. Verify plugin ID, architecture, lifecycle and Windows GUI editor support.
2. Keep the **original VST3 editor rendered by the native Windows host**. Capture/transport its visual output to Mac RAW's existing studio UI. A live video/remote-surface protocol is not equivalent to loading the VST binary on macOS; Windows is the actual host.
3. Send input (pointer movement, clicks, wheel, key events if permitted) from RAW Mac via an authenticated, low-latency channel back to the mapped plugin editor surface. Coordinates must be transformed for scaling/DPI; no arbitrary desktop control. Support focus, resizing, reconnect, single active operator. Prevent controlling arbitrary Windows apps.
4. Plugin communicates over USB to physical Bettermaker using the vendor's original implementation. Verify both directions (screen -> hardware and hardware -> screen) explicitly.
5. Audio is a **separate pipeline**: when Apogee Duet 3 becomes available, verify line-output -> physical EQ -> line-input routing, monitor, remote return, recording, and latency measurement. Never present USB control as analog audio processing.

## Immediate gates
- Run `node scripts/raw-v564-vst3-preflight.mjs` on studio Windows machine. This is **inspection only**, no plugin loads, MIDI or hardware commands.
- In the future, test the native VST3 host with the original plugin **while Cubase and Cantabile are closed**, protecting against multiple hosts simultaneously trying to own the device.
- Host/editor work requires a native Windows build (C++/VST3 hosting) and real desktop testing; Electron renderer cannot import .vst3 directly. Respect original vendor license and Steinberg SDK license.
- Keep the V563 readback bridge and legacy RAW GUI code as a recovery path, but do not use fake GUI controls as evidence of genuine VST3 hosting.

## Acceptance checklist (must be physically measured)
- [ ] Native Windows host loads Bettermaker VST3 independently of Cantabile/Cubase
- [ ] Genuine vendor GUI appears in Windows host
- [ ] GUI edits move physical hardware through vendor USB control
- [ ] Physical hardware knob edits update genuine editor in Windows host
- [ ] Original plugin window appears within Mac RAW's intended studio workspace via live remote surface
- [ ] Mac gestures manipulate vendor GUI and physical hardware in both directions
- [ ] Safe disconnect/reconnect, locking, DPI scaling and focus behavior verified
- [ ] Audio I/O through Apogee and physical Bettermaker measured separately
