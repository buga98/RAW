# RAW V5.94 — Windows installer with compiled original VST3 EditorHost

**Installer goal:** Users install RAW without separately compiling a VST3 host. The installer bundles a Windows x64 `editorhost.exe` compiled from Steinberg's official MIT-licensed VST3 SDK (including SDK LICENSE text). This is a genuine vendor plugin hosting executable, **not** our hand-drawn Bettermaker UI, and not a screen-streaming client.

## Boundaries
- **Included:** RAW Windows app, local original VST3 EditorHost executable, SDK license, V592 existing parameter-only network client, and a Control Room button to open the original Bettermaker editor in a separate native window.
- **Not included:** Bettermaker proprietary `MasteringEqualizer.vst3` binary, Bettermaker license/registration, Cubase, hardware drivers/physical hardware.
- **Not yet done:** Native parameter capture from the original client-side VST3, direct VST3 parameter writes/readback on Windows Studio, and verified physical Bettermaker control via V592.
- The V592 data-only endpoint remains operational for our original custom local preview surface; opening actual native VST3 is **not yet bridged** to those param events.

## Installer build
GitHub Actions `.github/workflows/raw-v594-original-host-installer.yml`:
1. Runs native host validation and V592 relay tests.
2. Clones official Steinberg VST3 SDK with submodules into a temporary directory.
3. Configures VS2022 x64 CMake and compiles `editorhost.exe` Release.
4. Copies ONLY editorhost executable and mandatory MIT LICENSE text to `remote-client-v594/native/`.
5. Stages RAW UI, V592 parameter transport, V594 native launcher and Electron process IPC.
6. Builds isolated unsigned NSIS setup `RAW-V594-Original-Bettermaker-Host-Windows-x64-Setup.exe`.

Package requires Steinberg SDK attribution, and cannot redistribute Bettermaker's proprietary plugin.

## User test on second Windows
1. Install RAW V5.94 alongside V5.92 (separate app ID). Enter existing private CLIENT token.
2. Open **Control Room**, find **ORIGINAL BETTERMAKER VST3 · LOKALNI HOST** card.
3. Click **PROVJERI INSTALACIJU**; the SDK host must show as included.
4. If missing original Bettermaker VST3, install it through manufacturer's official installer following licensing, then click check again.
5. Click **OTVORI ORIGINALNI BETTERMAKER**. The official editor should open in a separate local window, not as the RAW screenshot viewer.
6. Without local USB hardware, check whether original GUI allows changes; failure may be an actual vendor limitation. Report result without secrets.

**Do not expect physical Bettermaker on Studio to change yet.** The next dedicated C++ host milestone is parameter enumeration, capture and verified writes through V592 transport.

## Security
Only local, path-allowlisted installed VST3 under `C:\Program Files\Common Files\VST3` may launch; no arbitrary executable/URL injection from renderer. RAW IPC checks trusted main local Electron window. No capture/video streaming on V594 local host path. Vendor binaries are not bundled.
