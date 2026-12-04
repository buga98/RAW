# RAW V5.85 — Studio clean mode, ghost-free VST3 loader, verified-state diagnostics

## Windows user confirmation and issue
The V5.84 native loader and all three original vendor VST3 windows now launch and center correctly. After the loader closes, an apparent blur/ghost sometimes persists in the background until the user drags a window. This points to a compositor layer that was not fully invalidated after overlay removal.

## Changes
1. Remove `backdrop-filter:blur(8px)` from the RAW V5.83 opening overlay, replacing it with an opaque dark tint. Keeps professional appearance without GPU blur composition.
2. Destroy the temporary native topmost Electron cover immediately on success/error/timeout using `BrowserWindow.destroy()` (no user data lives in this temporary window). A graceful `close()` may leave a composited afterimage for additional frames. The original licensed VST3 EditorHost is left entirely untouched.
3. Default Windows launcher enters clean operator mode with **Programerski dio hidden**. Add `-DeveloperLabs` to explicitly show it for a fresh authorized verified owner in local testing. The Firebase owner/token checks still apply; setting this flag is NOT sufficient to grant access.
4. Native studio control panel adds **Check studio readiness** to report the original VST3 installation and whether the currently selected VST3 GUI host is ready. This is intentionally NOT proof of analog hardware, DSP processing, or actual ASIO routing.
5. Studio Session copies no longer describe actual Bettermaker hardware as 'confirmed' before testing it.

## Windows operator commands
Close RAW and any open EditorHost windows first.

```powershell
cd C:\remote-audio-workstation-v564
git status --short
if (git status --porcelain) { git stash push -u -m "RAW backup before V585" }
git fetch origin feature/raw-v585-clean-studio-and-loader-repaint
git switch -c feature/raw-v585-clean-studio-and-loader-repaint FETCH_HEAD
git branch --show-current
node --test tests/raw-v585-clean-studio-repaint.test.cjs tests/raw-v584-centered-native-loader.test.cjs tests/raw-v583-unified-vst3-opening.test.cjs tests/raw-v581-bettermaker-ready-window.test.cjs tests/raw-v580-floating-editor-layout.test.cjs tests/raw-v579-fullscreen-floating-studio.test.cjs tests/raw-v570-responsive-host.test.cjs tests/raw-v566-native-pilot.test.cjs
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\raw-v579-start-windows.ps1
```

Open all three original VST3 editor windows and confirm that the ghost/blur is gone **without moving or resizing the window**. Verify that only the ordinary studio controls are shown. Click **Check studio readiness** to see a per-vendor installed status and one active original editor readiness. It will explicitly state audio routing/hardware have **not** been verified.

To run the **developer lab**, close the current RAW process and launch explicitly:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\raw-v579-start-windows.ps1 -DeveloperLabs
```

The developer tab still appears only for its previously implemented authenticated/verified owner account in LOCAL TEST; anonymous users never gain access.

## Scope / production blockers
These steps improve presentation, lifecycle and readiness diagnostics. They do **not** convert the original vendor GUI preview into a real audio processor. Original Bettermaker and WesAudio plugins currently still share a one-active-EditorHost pilot. Real 3-plugin audio chain, Cubase readback, ASIO channel routing, monitored WAV print, session safety, licensing, billing and true installer QA all remain separate production prerequisites. Node contract tests do not prove physical audio, vendor editor redraw or DWM on the user's Windows workstation.
