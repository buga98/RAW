# RAW V5.75 — Studio Session, three native vendor plug-ins, test credits and analog print acceptance

Date: 2026-12-03. Development branch: `feature/raw-v564-native-vst3-host`.
**Source implemented, JS syntax checked, state-machine dry-run evaluated. Physical acceptance of this revision on the user's actual Windows/Mac studio is still outstanding.**

## Completed source code
- `raw-v573-studio-session.cjs`: 3-device analog rack selection, order, local simulated exclusive slot, metered test tokens, pause/end/reset, up to 4 hours. Explicit hardware-pilot mode permits only the verified Bettermaker, while all three can be selected in a dry-run chain.
- `raw-v573-studio-flow.js` + `.css`: embedded Studio Session dashboard inside RAW Control Room. Simple steps, wallet, hardware/demo switch, selected chain, rates, demo credit consumption, event history, quick WAV upload/navigation, original VST3 panel link and verified readiness warnings.
- `index.js`/ `preload.js`: fail-closed local test-only Electron IPC into the session model, no Stripe/Firebase writes, no arbitrary process execution from client.
- `raw-v573-native-inventory.cjs`: read-only bounded VST3 file inventory of Bettermaker MasteringEqualizer, WesAudio ngBusComp, WesAudio ngTubeComp. Original vendor VST3 binary detection is not proof of physical connection or proper USB/Ethernet control.
- Windows Studio Server GET `/inventory` over existing token-authenticated local port 7099; Mac Control Room can run Scan studio VST3 plugins and show installation detection.
- Native Windows RAW pilot menu: one original Bettermaker or one original ngBusComp/ngTubeComp vendor VST3 EditorHost preview at a time (if installed). Stop old EditorHost before switching. Original binaries not bundled.
- `scripts/raw-v573-studio-readiness.ps1`: read-only inventory of Windows VST3 files, Windows audio devices, registered ASIO driver names and required physical analog patch acceptance points.
- `scripts/raw-v574-start-studio.ps1`: convenient Windows two-process local test launcher with short-lived private token. Requires previously compiled V565 EditorHost and npm dependencies. No opening external ports.
- `scripts/raw-v574-start-mac.sh`: prompts privately for the same token, verifies existing SSH tunnel on port 7099 or opens one if absent, starts Mac Electron RAW.
- `scripts/raw-v575-analog-print-qc.cjs`: real stereo PCM WAV file QC (16/24/32-bit PCM, 32-bit float), sample rate, peak dBFS, unweighted RMS dBFS, clipping candidates, stereo correlation, duration, audio payload hash and capture-vs-source compatibility. **Does NOT capture from ASIO and cannot prove that audio travelled through physical hardware.**
- Node contract tests under `tests/raw-v573-*`, `raw-v574-*`, `raw-v575-*`; CI workflow for Windows/macOS runners.

## Studio launch for physical tests on Windows
1. Close old RAW/EditorHost and stop old Studio Server (Ctrl+C) to free 7099. On Windows PowerShell:
```powershell
cd C:\remote-audio-workstation-v564
git pull --ff-only
node --test tests/raw-v573-studio-session.test.cjs tests/raw-v573-native-inventory.test.cjs tests/raw-v574-vendor-preview.test.cjs tests/raw-v575-analog-print-qc.test.cjs
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\raw-v573-studio-readiness.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\raw-v574-start-studio.ps1
```
2. Copy the newly generated private token from the launcher to your Mac without sharing it in chat. The previously shared token should never be reused.
3. Two terminal windows open: the RAW Electron Studio and local-only Studio Server. In RAW choose `RAW Native VST3 Pilot > Open Original Bettermaker`. Leave original GUI visible. The optional WESAUDIO preview menu entries work only when their original licensed VST3 files are installed and not already opened by another EditorHost.
4. If the V572 window-only image is blank, stop Studio Server and rerun the launcher with `-LegacyScreenCapture -SkipPluginCrop` (after closing all old Studio processes); screenshot fallback is less private and the Windows host must remain unobscured. No commercial use.

## Launch Mac client
The Mac is the customer simulator; the Windows PC is the physical Studio Server. On Mac Terminal:
```bash
cd ~/RAW-v566-test
git pull --ff-only
node --test tests/raw-v573-studio-session.test.cjs tests/raw-v573-native-inventory.test.cjs tests/raw-v574-vendor-preview.test.cjs tests/raw-v575-analog-print-qc.test.cjs
bash scripts/raw-v574-start-mac.sh
```
The Mac script reuses a working SSH local tunnel or opens it; override server SSH if needed:
```bash
RAW_STUDIO_SSH=rawssh@YOUR_WINDOWS_LAN_IP bash scripts/raw-v574-start-mac.sh
```
Enter new token privately at the prompt.

RAW > Control Room:
1. **Studio Session**: three device cards; configure chain and order; show test rates.
2. Select **3-Device Demo** and **Add 20 Demo Tokens**.
3. **Reserve Demo Slot**, **Start Session**, watch demo credit balance decrement, **Pause**, **End Session**, **Reset Demo**.
4. Select **Real Bettermaker Pilot** to see a single verified control device. This is still NOT real audio processing or real-money billing.
5. Press **Scan studio VST3 plugins** to check installed licensed control plugins. A positive installation result is not proof hardware is connected.
6. Press **Open original VST3 control** to scroll to the existing native Bettermaker panel; **Connect Studio**, choose Fit, 100% or Focus Studio. Test safe knob control with studio monitors turned down.

## Verify analog print when an external audio interface is available
Audio patch: Studio DAC stereo outputs -> Bettermaker analog inputs -> selected physical compressors (as wired) -> Studio ADC stereo inputs. The physical patch **must** match the displayed chain. Changing a UI chain order does NOT move physical patch cables; dynamic reordering requires manual repatching or a controllable analog router.

After an external program or the future Studio Engine records the physical return, run:
```powershell
node .\scripts\raw-v575-analog-print-qc.cjs "C:\audio\source.wav" "C:\audio\analog-capture.wav"
```
It reports file technical quality but cannot prove physical analog signal path. For analog proof, capture tests must verify hardware controls and out-of-band bypass/noise/latency/level checks.

## Not delivered / hard production blockers
- No finished real-time ASIO/CoreAudio duplex engine; audio interface on test machine is not verified; no actual analog WAV print or remote PCM monitoring path.
- ngBusComp and ngTubeComp physical hardware/plugin bidirectional verification are **not** yet performed. Their standalone vendor preview is not a single host containing an audio-processing chain.
- The demo chain and token meter do not apply real checkout/credits or reserve an exclusive physical studio lease. No real money is touched.
- JPEG image transport still exists in V572. The experimental Win32 PrintWindow option is not a professional 30/60 FPS native GPU/WGC/WebRTC stream, so client can still see lag. Need real low-latency video plus structured VST3 parameter/control state.
- Proper WAN security: identity, lease enforcement, timeouts, audit logs, secure session cryptography and exclusive hardware access are not complete.
- The dynamic chain is visual and simulated: a real analog chain needs correct physical cabling, patchbay, safe channel gain staging, driver setup and measured loopback.

## Realistic progress and acceptance
User-confirmed **Mac -> original Windows plugin -> physical Bettermaker control** remains a major technical milestone. V573–V575 add meaningful usability and validation, but they do not justify calling the whole product 80% complete. Review production readiness only after a real analog stereo audio print, reliable playback/monitoring, full three-device physical control, low-latency GUI/video, authentic session lease/billing and end-to-end recovery all pass.
