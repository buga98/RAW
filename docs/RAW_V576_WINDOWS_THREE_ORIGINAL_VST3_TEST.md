# RAW V5.76 — Windows-only original Bettermaker + WesAudio native plugin test

The native Studio Console now includes an **original VST3 chooser for Windows RAW**: Bettermaker MasteringEqualizer, WesAudio ngBusComp, WesAudio ngTubeComp. This opens exactly one ORIGINAL vendor plugin at a time in the previously built VST3 SDK EditorHost, then shows its window through the local authenticated RAW capture stream. It does NOT fabricate or embed WesAudio knobs using CSS. It does NOT load three active VST3s simultaneously or provide a physical analog audio chain.

## Step 1: Verify WesAudio original software is installed on Windows
From PowerShell:
```powershell
cd C:\remote-audio-workstation-v564
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\raw-v573-studio-readiness.ps1
```
Look for `ngBusComp` and `ngTubeComp` under `plugins`, and `originalVst3Detected: true`. The output is read-only and includes detected Windows audio/ASIO names, but does not prove connected hardware. If either is missing, install the **official WesAudio Windows plugin bundle** from https://wesaudio.com/download/ (the package contains VST3 and GConManager). Follow the vendor's official installer instructions; do not copy binaries from third-party pages. The VST3 install can include manufacturer subfolders under `C:\Program Files\Common Files\VST3`. Restart RAW Studio after installation.

If a plugin is installed but the scan cannot find it, use this diagnostic and review the exact names:
```powershell
Get-ChildItem 'C:\Program Files\Common Files\VST3' -Recurse -ErrorAction SilentlyContinue |
 Where-Object { $_.Name -match 'ngbus|ngtube|wesaudio' } |
 Select-Object -ExpandProperty FullName
```
Do not alter an install directory by hand. The allowlisted resolver targets the vendor names ngBusComp/ngTubeComp.

## Step 2: Update Windows Studio and run unit tests
Close all RAW/Electron windows, EditorHost and old Studio Server consoles (Ctrl+C in server). From fresh PowerShell:
```powershell
cd C:\remote-audio-workstation-v564
git pull --ff-only
node --test tests/raw-v576-windows-integrated-vendor-selector.test.cjs tests/raw-v574-vendor-preview.test.cjs tests/raw-v573-native-inventory.test.cjs
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\raw-v574-start-studio.ps1
```
This opens two Windows PowerShell windows: RAW Electron and native studio HTTP server at 127.0.0.1:7099. It generates an ephemeral private token in process environment; **no Mac or SSH is needed for Windows local pilot**. Windows RAW itself uses the same token to contact the local server. On a black editor image, stop both app and server and restart with:
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\raw-v574-start-studio.ps1 -LegacyScreenCapture -SkipPluginCrop
```
The fallback captures the visible studio client rectangle, not arbitrary off-screen windows.

## Step 3: Test in RAW GUI
1. Open Windows RAW > Control Room.
2. Locate `RAW · Bettermaker Mastering Equalizer` panel (the heading preserves history; actual selected device can change in V576).
3. In `Original studio VST3`, press `WesAudio ngBusComp` (or Bettermaker/ ngTubeComp). Missing original VST3 must return `ORIGINAL_VST3_NOT_INSTALLED` — that is not a RAW fake plugin.
4. Once the original native EditorHost window appears on Windows, press `Connect Studio` in the same RAW panel. Observe the actual native vendor editor streamed locally.
5. To switch plugin, press `Close Plugin`, then another processor button. With a single EditorHost, switching while active is intentionally blocked.
6. Press `Scan studio VST3 plugins` in Studio Session to view installation-only inventory (not real hardware availability).
7. Test Fit / + / − / 100% and Focus Studio, and report screenshot or capture errors.

Do not attempt to drive real attached hardware without qualified cabling and monitors turned down. The VST3 EditorHost here is a **native editor preview** and does not provide production audio through the analog hardware.

## Implementation and tests
- `raw-v566-native-pilot.cjs` now has validated Electron IPC `raw-v576-studio-device`, bound only to the local RAW `index.html`, with three allowlisted device IDs and status/start/stop operations; no renderer-provided file path is accepted.
- `index.js` exposes localStudioNativeEnabled and wires ipcMain into existing Windows native pilot.
- `preload.js` exposes `nativeStudioV576` without Node/file system execution in renderer.
- `raw-v569-embedded-control-room.js` and CSS show Windows-only original VST3 selector, launch errors and current selected device in same RAW.
- `tests/raw-v576-windows-integrated-vendor-selector.test.cjs` and GitHub Windows/macOS CI verify contracts.
- Known limitation: the panel displays one original EditorHost at a time. This is a safe proof of original plugin host integration, not three simultaneous audio processors.

No code from the original licensed VST3 plugins is included in this repository.
