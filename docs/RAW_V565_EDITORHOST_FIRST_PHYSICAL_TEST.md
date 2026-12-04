# RAW V5.65 — genuine Bettermaker VST3 EditorHost pilot

Purpose: Verify **our own built executable** (from the official cross-platform Steinberg VST3 SDK EditorHost sample) can load the user's original, licensed Bettermaker Mastering Equalizer **on Windows** with Cubase/Cantabile closed. No files from the proprietary plugin are committed.

This is an experimental **local editor host**, not yet RAW's finished native host, audio engine or remote Mac viewer. The official EditorHost opens vendor GUIs on Windows and macOS where compatible plugin builds are installed.

## Run on Windows 11 with Visual Studio Build Tools 2026

From PowerShell:
```powershell
cd C:\remote-audio-workstation-v564
git pull --ff-only
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\raw-v565-editorhost-pilot.ps1 -Action Check
```

If `CMake: NOT_FOUND`, open Visual Studio Installer > Build Tools 2026 > Modify > **Desktop development with C++** (ensure **C++ CMake tools for Windows**, MSVC and Windows 11 SDK are selected), then re-run Check.

The next steps are separate by design:
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\raw-v565-editorhost-pilot.ps1 -Action Setup
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\raw-v565-editorhost-pilot.ps1 -Action Build
# Close Cantabile and Cubase before using the physical Bettermaker
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\raw-v565-editorhost-pilot.ps1 -Action Run
```

Setup downloads the third-party SDK source with submodules into `.raw-tools/vst3sdk` (not into Git). Record `git -C .raw-tools/vst3sdk rev-parse HEAD` for reproducibility. Build produces native binary into `.raw-tools/vst3sdk-build`. Run loads the user's original plugin path and should open the vendor editor.

**Acceptance**: The original editor opens; adjusting EQ frequency from Windows changes the physical Bettermaker, and turning the physical knob updates the vendor GUI. If not, record the error without claiming success. Do not have two hosts simultaneously attempting to own the same hardware.

**Not included:** Mac/Windows remote viewport capture, remote control injection, session lease, audio I/O, audio streaming, mastering or export. Those are subsequent native service/core/client integration steps.

## Cross-platform architecture requirement

Production design must support macOS and Windows studio hosts as well as macOS and Windows clients. The native host implementation and audio backend are OS-specific, while session security, chain/transport protocol and client application are portable. A Windows VST3 binary cannot execute on macOS; each host uses locally installed compatible plugin builds. iOS support, if pursued, is a separate client strategy.
