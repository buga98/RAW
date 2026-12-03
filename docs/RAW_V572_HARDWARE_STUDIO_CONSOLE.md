# RAW V5.72 — Original Hardware Studio Console (private experimental pilot)

This revision turns the already-proven Windows Bettermaker VST3 → Mac RAW control pilot into a more usable studio console. **The operator has confirmed Mac → Windows original VST3 → physical Bettermaker control using earlier versions. This V572 revision has NOT yet been tested on their two machines.**

## Actual delivered improvements

1. **Plugin content capture (Windows)**: V568 persistent PowerShell worker now uses `GetClientRect` + `ClientToScreen` for screenshots AND pointer coordinates. The host title bar is excluded. On V572, the native editor client is the default geometry; prior V568 captured the entire window rectangle.
2. **Optional precise plugin child-window crop**: set `RAW_V572_PLUGIN_CHILD_CROP=1` on Windows Studio Server to select the largest visible child HWND within the original native editor's client area, when available. It keeps correct mapped mouse clicks. If the vendor draws directly in the parent client or the heuristic selects an inappropriate child, set to 0.
3. **Optional window-only capture**: set `RAW_V572_WINDOW_CAPTURE=1` on Windows Studio Server to call Win32 `PrintWindow(PW_CLIENTONLY | PW_RENDERFULLCONTENT)`. Intended to avoid leaking windows overlaid on the studio desktop, unlike the older `Graphics.CopyFromScreen`. **Not all VST3 plugin rendering technologies support PrintWindow**: it may return blank/black or fail; use 0 for compatibility if so. **This is experimental, not Windows Graphics Capture/WebRTC.** Never display confidential content over the editor if using screen-copy compatibility mode.
4. **JPEG quality 72**, transmitted over the same token-authenticated local-only port 7099 and SSH tunnel. No new services, ports, plugins or SDK builds.
5. **Mac RAW Studio Console** embedded into the main RAW Control Room with Fit, 100%, +/− zoom, true 1:1 pointer mapping at all zoom levels and native size scroll.
6. **Focus Studio** in the RAW app: expands just the analog hardware console across available RAW window area, exit via button or Esc. Not a second app window, not Mac OS fullscreen.
7. Actual rolling FPS, per-frame elapsed millisecond metrics, capture scope (plugin-view/editor-client) and capture mode (window/client-screen). These values reflect real observed behavior, NOT a promised 30/60 FPS.
8. Poll begins next frame ~80ms after prior frame completes, pauses while Control Room is hidden, and serializes pointer commands so mouse-up cannot overtake preceding move operations.
9. Keeps existing original VST3 plug-in, Bettermaker hardware integration, authenticated SSH tunnel, RAW studio server, old standalone viewer and V568 fallback. No product billing or real analog audio I/O turned on.

## Update Windows (studio machine)
Quit the Windows RAW and EditorHost from V570; keep existing SSH tunnel on Mac if it's still up. In **PowerShell A**:
```powershell
cd C:\remote-audio-workstation-v564
git pull --ff-only
node --test tests/raw-v572-studio-console.test.cjs tests/raw-v571-mac-remote-launch.test.cjs tests/raw-v570-responsive-host.test.cjs tests/raw-v569-embedded-native-editor.test.cjs tests/raw-v568-native-worker.test.cjs tests/raw-v567-remote-native-pilot.test.cjs tests/raw-v566-native-pilot.test.cjs
$env:RAW_V566_NATIVE_PILOT="1"
$env:RAW_V569_BRANDED_HOST="1"
npm start
```
From `RAW Native VST3 Pilot > Open Original Bettermaker (LOCAL TEST)`; keep original vendor editor visible on studio display. If the branded Window is too tall/wide or C++ VST3 editor isn't scaled, the user can resize within the documented native limits.

Stop only prior Studio Server **PowerShell B** using Ctrl+C. Start with **new private** token (the previously shared token is compromised), enable new capture:
```powershell
cd C:\remote-audio-workstation-v564
$env:RAW_V567_REMOTE_PILOT="1"
$env:RAW_V568_PERSISTENT_WORKER="1"
$env:RAW_V572_PLUGIN_CHILD_CROP="1"
$env:RAW_V572_WINDOW_CAPTURE="1"
$bytes=New-Object byte[] 32
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$env:RAW_V567_TOKEN=([Convert]::ToBase64String($bytes)).TrimEnd('=').Replace('+','-').Replace('/','_')
Write-Host "PRIVATE MAC TOKEN:" $env:RAW_V567_TOKEN
node raw-v567-studio-server.cjs
```
Do not send token in chat. Port 7099 remains localhost-only. Use existing SSH tunnel.

If Windows PrintWindow shows black/blank, stop **only** the Studio Server and restart with:
```powershell
$env:RAW_V572_WINDOW_CAPTURE="0"
node raw-v567-studio-server.cjs
```
Same token and port. You can also set `RAW_V572_PLUGIN_CHILD_CROP="0"` if wrong area is captured, then restart server. This should recover V568-style client-screen capture and input without reverting the main RAW app.

## Update Mac (client computer)
Quit RAW fully with Cmd+Q. Keep existing SSH tunnel on 7099 if operational. In the SAME Mac terminal with the token configured (or paste the new private Windows token securely):
```bash
cd ~/RAW-v566-test
git pull --ff-only
node --test tests/raw-v572-studio-console.test.cjs tests/raw-v571-mac-remote-launch.test.cjs tests/raw-v570-responsive-host.test.cjs
export RAW_V567_REMOTE_PILOT=1
read -s "RAW_V567_TOKEN?Paste new private Windows token: "
export RAW_V567_TOKEN
echo
curl -fsS -H "Authorization: Bearer $RAW_V567_TOKEN" http://127.0.0.1:7099/status
npm start
```
RAW → Control Room → RAW Bettermaker Mastering Equalizer → Connect Studio. Observe plugin only, try Fit, 100%, +/- and Focus Studio, then use an EQ frequency knob with low/muted studio volume. Confirm Windows original plugin and *physical hardware* both change.

## Important boundaries
This is still experimental JPEG snapshots through a persistent Windows PowerShell worker over SSH. It is not GPU-based 30–60 FPS capture, not a fully isolated native VST3 GUI compositor, and performance gains are not confirmed until FPS/latency values are measured on both machines. True remote production design still needs a native Windows Graphics Capture / frame encoder and VST3 parameter bridge where supported, explicit lease-based access security and real ASIO/CoreAudio analog audio routing/print.
