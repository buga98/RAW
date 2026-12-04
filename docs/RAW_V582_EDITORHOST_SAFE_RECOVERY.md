# RAW V5.82 — Bettermaker EditorHost safe recovery

## Problem from Windows acceptance
V5.81 launched original VST3 EditorHost with `windowsHide:true`, then relied on a Windows helper to find a hidden top-level HWND and reveal it. On the user's actual Windows PC the Bettermaker editor did **not** appear. Because the helper's stderr was discarded, no useful failure was shown.

## Change
- Restore the **previously working visible EditorHost startup** (`windowsHide:false`).
- Remove the new hidden-HWND enumeration logic; use the known-working native `MainWindowHandle` path.
- Keep requested Bettermaker outer window size **1250×840** where the monitor permits; do not resize WesAudio original editors.
- Keep per-device position storage from V5.80.
- Keep the RAW loading indicator and trusted IPC readiness signal, and report PowerShell helper exit errors instead of showing an endless spinner. If the helper fails, the **original VST3 window is still visible**.
- A brief upper-left-to-centered position movement can return with the safe startup strategy. Fixing that perfectly requires work in the C++ native EditorHost instead of hiding a third-party plugin before initialization.

## Test in PowerShell
Close both RAW and every EditorHost first.

```powershell
cd C:\remote-audio-workstation-v564
git status --short
git fetch origin feature/raw-v582-editorhost-safe-recovery
git switch -c feature/raw-v582-editorhost-safe-recovery FETCH_HEAD
git branch --show-current
Select-String -Path .\raw-v566-native-pilot.cjs -Pattern 'windowsHide:false'
node --test tests/raw-v581-bettermaker-ready-window.test.cjs tests/raw-v580-floating-editor-layout.test.cjs tests/raw-v579-fullscreen-floating-studio.test.cjs tests/raw-v570-responsive-host.test.cjs tests/raw-v566-native-pilot.test.cjs
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\raw-v579-start-windows.ps1
```

If Git refuses to switch because of local edits, save them first using `git stash push -u -m "RAW before V582 safe recovery"`, then retry the fetch and switch. **Do not run `git stash pop` on top of this version.** If the branch name already exists, inspect it; do not reset or discard files.

In RAW > Mastering Control Room > original Bettermaker:
- EditorHost should launch visibly, even if the branding/positioning helper errors.
- The RAW loading indicator should be present while the IPC window confirmation is pending, then show either ready or a specific helper error.
- Check **all lower knobs** and whether the vendor GUI itself adapts to 1250×840. Enlarging outer HWND cannot guarantee resizing internal licensed UI.
- Switch to ngBusComp/ngTubeComp and back; check close, focus, second launch, and recalled positions.
- Verify on Windows display scaling 100% and 125%. Capture whole desktop and the RAW helper error if encountered.

## Verification scope
Changes committed to GitHub, source reviewed. Windows proprietary VST3 operation and Node tests are **pending** until executed on the actual Windows workstation. This is native GUI recovery, not proof of actual analog audio routing, multi-plugin DSP processing, or Cubase MIDI hardware readback.
