# RAW V5.86 — Native loader DWM ghost remediation

## Observed Windows screenshot
Original WesAudio ngBusComp VST3 foreground window is visible, centered and functional. The RAW application *behind* it remains unusually dark as if the loader is still covering it, even after native readiness. The dark layer reportedly disappears only when the operator drags a window. This is characteristic of a stale Windows Desktop Window Manager (DWM) composition frame. The exact cause must still be confirmed on the Windows host.

## Changes
- V5.85 destroyed the temporary fullscreen, topmost Electron BrowserWindow while still shown. V5.86 deliberately **demotes** the window from always-on-top, then **hides** it to invalidate the composed region, and **only then destroys** its HWND.
- The in-RAW loader now removes its fullscreen DOM element from the tree after completion instead of merely setting the HTML `hidden` attribute. The same element is reattached before the next editor is opened.
- All existing original VST3 host startup rules remain unchanged: **visible** EditorHost, native per-vendor positioning/centering, unchanged original licensed GUIs, no fake DSP/hardware claims.
- The Windows launcher gains optional `-NoNativeCover`. This disables **only** the separate topmost fullscreen native cover (that was introduced in V5.84). The RAW window loader still runs and original VST3 editors continue launching. Initial small native EditorHost may flash in this diagnostic mode.

## Safe Windows test

Close RAW and any EditorHost instances before switching branches.

```powershell
cd C:\remote-audio-workstation-v564
git status --short
if (git status --porcelain) { git stash push -u -m "RAW backup before V586" }
git fetch origin feature/raw-v586-loader-ghost-cleanup
git switch -c feature/raw-v586-loader-ghost-cleanup FETCH_HEAD
node --test tests/raw-v586-loader-ghost-cleanup.test.cjs tests/raw-v585-clean-studio-repaint.test.cjs tests/raw-v584-centered-native-loader.test.cjs tests/raw-v583-unified-vst3-opening.test.cjs tests/raw-v581-bettermaker-ready-window.test.cjs tests/raw-v580-floating-editor-layout.test.cjs tests/raw-v579-fullscreen-floating-studio.test.cjs tests/raw-v566-native-pilot.test.cjs
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\raw-v579-start-windows.ps1
```

Open ngBusComp and verify that the dark layer disappears **without dragging** any window. Repeat with ngTubeComp and Bettermaker, checking all original GUI controls and switching. Close and reopen to test repeated loader disposal.

### If the dark layer still persists
Close RAW and restart it with no separate full-screen native cover:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\raw-v579-start-windows.ps1 -NoNativeCover
```

This test isolates the cause:
- Dark ghost **gone**: Windows DWM + extra topmost native loader are implicated. Keep the safe no-cover mode temporarily; do not hide EditorHost at spawn (that broke V5.81).
- Dark ghost **still present**: inspect RAW's renderer overlay and Electron compositing/GPU, with a screenshot taken after the loader finishes.
- The user should not need to move the window or restart Windows to refresh it.

## Verification scope
Node contract tests committed; Windows display behavior is pending actual operator acceptance. Fixing an external proprietary VST3 startup without any initial frame may require changes in the C++ native EditorHost executable. No ASIO/analog signal path or actual simultaneous VST3 audio processing has been added in V5.86.
