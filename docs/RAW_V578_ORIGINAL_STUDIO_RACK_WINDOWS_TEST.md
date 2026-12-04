# RAW V5.78 — Original three-device VST3 Rack inside RAW (Windows local pilot)

**Hardware test state:** User has confirmed that original licensed VST3 GUIs for Bettermaker MasteringEqualizer, WesAudio ngBusComp, and WesAudio ngTubeComp each open in a separate EditorHost Windows window. This change is the in-RAW original VST3 presentation workflow; **unverified on the user's actual Windows PC until tested**.

### Changes delivered
- `raw-v566-native-pilot.cjs` now has validated **atomic device switching**. RAW waits for the previously managed `editorhost.exe` to exit before launching the new original vendor .vst3 (three allowlisted IDs; no arbitrary paths, no extra processes). If the old EditorHost cannot be stopped within 1.8 s, switching fails safely instead of opening a competing host.
- `raw-v569-embedded-control-room.js`: choose one original Bettermaker/ngBusComp/ngTubeComp in the RAW app; pressing the device button now automatically switches the native host, updates the actual vendor plugin name and initiates the existing RAW authenticated original VST3 live viewport, without requiring a second Connect click.
- The panel's live frame loop tolerates the short period between native host spawn and plugin window creation.
- `raw-v573-studio-flow.js`: each device step in the demo chain has **VIEW ORIGINAL VST3** to switch preview directly into the same RAW Studio Console. The demo chain and test tokens remain simulated, clearly separate from physical audio processing.
- `tests/raw-v578-native-rack.test.cjs`: switch/timeout/chain integration contracts. GitHub Windows and macOS native studio CI pass.

### Windows test (Mac NOT needed)
Close prior RAW, Studio Server and EditorHost windows first (Ctrl+C in server console). Then PowerShell:

```powershell
cd C:\remote-audio-workstation-v564
git pull --ff-only
node --test tests/raw-v578-native-rack.test.cjs tests/raw-v576-windows-integrated-vendor-selector.test.cjs tests/raw-v574-vendor-preview.test.cjs tests/raw-v573-native-inventory.test.cjs
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\raw-v574-start-studio.ps1
```

Open Windows RAW → **Mastering Control Room** → **RAW Original VST3 Studio Rack**. Under **Original studio VST3**, press Bettermaker, ngBusComp or ngTubeComp. A separate native EditorHost process will still start because the original vendor binaries cannot be run as DOM controls, but the live GUI should display within the RAW panel as well; the panel automatically requests frames and exposes knob input.

In **Studio Session**, build a demo chain and press **VIEW ORIGINAL VST3** on each chain stage, including WesAudio devices.

**Important limitations:**
1. This is the existing authenticated JPEG/native-window client-area presentation. The vendor EditorHost Windows window is **still an independent backend process**. There is NO true native HWND re-parenting inside Electron or GPU-encoded low-latency video yet, so the RAW view is a live mirror/input bridge, not in-process VST3 embedding. On Windows, the backend HWND may come to the foreground during actual mouse interaction. True native docking remains a separate integration milestone.
2. RAW can show each original GUI, one at a time; it does not yet host three simultaneous VST3 processors, move physical analog cables or print actual analog audio.
3. For PrintWindow black frames (some hardware-accelerated vendor UIs), stop both app/server and launch:
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\raw-v574-start-studio.ps1 -LegacyScreenCapture -SkipPluginCrop
```
   In legacy screenshot mode, the separate EditorHost needs to remain visible and unobstructed. Do not send sensitive desktop content through screen-copy mode.
4. WesAudio original GUIs may show **Click to connect** without the corresponding physical hardware; GUI loaded does NOT imply real hardware linked.
5. The combined chain is a demo selection; rates and credits are simulations only. Real audio ASIO/ADC/DAC and exclusive production leases remain pending.

### Next milestone
After V578 is physically verified on the user's Windows PC: experiment with **native EditorHost/Electron HWND docking** behind a strict local-only opt-in flag and reliable undo; then design a true multi-plugin host/process and physical ASIO audio chain. Never describe a screenshot mirror as true native window embedding.
