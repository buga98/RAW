# RAW V5.80 — persistent native floating VST3 window layout (Windows)

This is a non-audio desktop usability improvement atop V5.79. RAW's main Windows workspace remains maximized (not kiosk fullscreen). The original licensed Bettermaker MasteringEqualizer, WesAudio ngBusComp and ngTubeComp continue to open in separate vendor-controlled EditorHost windows.

When a native editor is moved, its top-left coordinates are saved under `%LOCALAPPDATA%\\RAW\\plugin-windows\\<device>.json` (one small file per allowlisted plugin). The next launch restores the position only if at least an 80px grab area is on an attached monitor; otherwise the editor is centered on its current working display. Vendor UI size, DPI scale, zoom and plugin parameters remain untouched.

The PowerShell helper stays alive while its associated EditorHost process lives, tracks window position roughly once per second, and stops when the process exits (including PID-reuse protection). A failure to read/write the optional layout file never blocks the plugin editor. No app passwords, session data, audio samples, or hardware controls are stored.

## Check

```powershell
cd C:\remote-audio-workstation-v564
git fetch origin
git switch --track origin/feature/raw-v580-persistent-floating-editor-layout
node --test tests/raw-v580-floating-editor-layout.test.cjs tests/raw-v579-fullscreen-floating-studio.test.cjs
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\raw-v579-start-windows.ps1
```

Open original Bettermaker, move its separate native window, keep it open at least two seconds and close it. Reopen: the location should be restored. Repeat with ngBusComp, which should remember its **own** position. Disconnect a second monitor and reopen a plugin: its window should center on an available monitor rather than restoring inaccessible coordinates. Test Windows at 100% and 150% scaling. The existing V5.79 restriction remains: one managed editor host at a time, and opening a GUI is not evidence of an operational audio processing chain.

This change is source-reviewed only until tested on a real Windows desktop with installed vendor plugins. CI Node contract tests do not execute Win32 APIs.
