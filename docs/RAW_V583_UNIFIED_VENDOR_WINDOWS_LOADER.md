# RAW V5.83 — Unified Original VST3 Floating Window & Loader

## Based on verified Windows user feedback
- **Bettermaker MasteringEqualizer**: original vendor editor reliably opens and its outer host reaches a useful size around 1250 × 840 px.
- **WesAudio ngBusComp/ngTubeComp**: both start too small and require manually maximizing the separate native host to reveal their editor.
- Original EditorHost launches at the upper-left before the positioning helper centers it.

## Changes
1. Keep V5.82's confirmed-safe **visible** EditorHost process launch. Never hide a licensed plugin during startup: V5.81 caused an invisible editor regression.
2. All three original VST3 host windows request the same minimum **1250 × 840** outer window size, limited to the active monitor working area (minus 24 px). This adjusts the Win32 host rectangle, **not** the underlying licensed plugin's raster zoom.
3. For ngBusComp and ngTubeComp only, automatically reproduce the user's working manual maximize/restore to initialize their vendor content, then size and center. No explicit maximize is required from the operator, if the original VST3 honors the Win32 host sequence.
4. Keep each device's saved position from V5.80, and the trusted `RAW_EDITOR_READY` acknowledgement from the Windows helper.
5. The RAW renderer now displays an obvious centered loader overlay *before* asking the Electron main process to launch native EditorHost. It follows native window readiness, and is closed on success or error. The existing detailed status/warning panel remains.
6. Existing Windows native studio hardware restrictions, Mac remote JPEG workflow, billing, and DSP code are unchanged.

## Known UI limitation
A third-party original VST3 EditorHost is a separate **top-level Windows process**. Its visible startup window may briefly appear in a corner before the PowerShell helper moves it. The loader is inside **RAW Electron**, so it cannot cover that external HWND when Windows puts the vendor process in front. Truly zero-flicker startup requires C++ EditorHost window construction/splash integration; forcing `windowsHide:true` again is explicitly prohibited by V5.81 Windows evidence.

## Windows steps
Close RAW and existing EditorHost processes first. DO NOT use `git reset --hard`. Check the current tree:

```powershell
cd C:\remote-audio-workstation-v564
git status --short
```

If there are local changes, save them before switching:
```powershell
git stash push -u -m "RAW before V583"
```

Fetch and switch using `FETCH_HEAD` since this checkout does not always fetch remote branches with ordinary `git fetch origin`:
```powershell
git fetch origin feature/raw-v583-unified-vst3-opening-loader
git switch -c feature/raw-v583-unified-vst3-opening-loader FETCH_HEAD
git branch --show-current
node --test tests/raw-v583-unified-vst3-opening.test.cjs tests/raw-v581-bettermaker-ready-window.test.cjs tests/raw-v580-floating-editor-layout.test.cjs tests/raw-v579-fullscreen-floating-studio.test.cjs tests/raw-v570-responsive-host.test.cjs tests/raw-v566-native-pilot.test.cjs
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\raw-v579-start-windows.ps1
```

## Manual acceptance order
1. RAW maximized. Click Bettermaker: loader should appear in RAW, native original window should still open and end centered / large. Confirm visible bottom controls.
2. Close plugin, click ngBusComp: should automatically maximize/restore, then settle centered / large without a manual maximize click. Confirm **actual full GUI contents**, not just a larger blank host frame.
3. Repeat ngTubeComp.
4. Reopen each, check last position restoration, including a second monitor; switch Bettermaker → ngBusComp → ngTubeComp → Bettermaker.
5. Test if editor window was manually resized or moved; test 100% and 125% Windows scaling. If GUI is clipped/blank, report monitor resolution, display scaling and full screenshot.
6. Confirm loader disappears when helper reports ready and shows a meaningful error when helper cannot position the host.

Automated tests are source/Node-contract verification only. Actual Win32 GUI content/coordinates and USB/analog physical hardware cannot be confirmed without running on the studio PC.

## Scope
Original three vendor editors are still a **single-editor VST3 GUI pilot**, NOT three concurrent audio processors, not an ASIO/audio patch chain, not connected physical gear, and not proof of MIDI readback. Audio routing remains a separate milestone.
