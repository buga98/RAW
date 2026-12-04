# RAW V5.81 — ready-first Bettermaker editor window

## User report
On a Windows monitor with the RAW main app maximized, the original Bettermaker VST3 editor was approximately 1000 pixels wide and too short to show its lower knobs. At startup the native window visibly flashed at the upper-left before RAW moved it to screen centre.

## Changes
1. The existing original licensed VST3 SDK EditorHost now starts with the Windows hidden-startup flag. The helper enumerates top-level windows owned by that **specific process ID**, including hidden windows, rather than relying on the visible MainWindowHandle.
2. Bettermaker alone requests a starting outer EditorHost size of at least **1250×840 physical pixels**, clamped to the available monitor's **working area minus 24 pixels** in each dimension. This is a window resize, NOT a change to the original plugin's internal pixel scale or a promise to reveal every control on a short monitor.
3. Window dimensions and coordinates are applied **before** calling ShowWindowAsync. The original WesAudio vendor editors retain their original sizes.
4. The PowerShell helper sends `RAW_EDITOR_READY` to its owning Electron main-process listener only after the native window has been positioned and shown. The local RAW Control Room shows an animated loading state and checks readiness through its existing trusted IPC; unlike V5.80, process spawn alone is no longer described as an editor ready to use.
5. Existing V5.80 separate positioning per device remains. The plugin files and hardware controls are never modified.

## Manual acceptance on the Windows studio

**Close the current RAW and EditorHost windows first.** Do not use `git reset --hard`, and do not overwrite local changes.

```powershell
cd C:\remote-audio-workstation-v564
git status --short
git fetch origin feature/raw-v581-bettermaker-ready-window
git switch -c feature/raw-v581-bettermaker-ready-window FETCH_HEAD
node --test tests/raw-v581-bettermaker-ready-window.test.cjs tests/raw-v580-floating-editor-layout.test.cjs tests/raw-v579-fullscreen-floating-studio.test.cjs tests/raw-v570-responsive-host.test.cjs tests/raw-v566-native-pilot.test.cjs
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\raw-v579-start-windows.ps1
```

Open Mastering Control Room > original Bettermaker. Expect RAW to show a loading spinner until the original editor is positioned, then the native plugin window appears. Test its lower controls. Note the actual monitor resolution and Windows scaling (100/125/150%). Move Bettermaker, close and reopen to check position recall. Repeat opening ngBusComp/ngTubeComp and switching devices; confirm they retain vendor dimensions.

**If the editor opens but lower controls are still clipped:** the installed VST3 UI might have a non-resizable internal canvas or the monitor may be too short (840 px cannot fit in a 768 px work area). Use Windows Display Settings > Scale to test at 100%, or test on a taller monitor. The native host cannot guarantee vendor scaling. Provide a screenshot of the full open editor plus Windows resolution/scaling. Do not equate opening an editor window with actual audio routing.

## Honest scope
Native loading and outer EditorHost geometry only. This branch does not add multiple simultaneously active vendor VST3 processors, patchbay, ASIO physical routing, live Cubase MIDI hardware readback, analog signal processing, audio print, or production-ready payment/session leasing. These require explicit independent acceptance. Node source-contract tests cannot execute Win32 APIs and need real Windows testing.
