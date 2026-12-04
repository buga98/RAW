# RAW V5.69 — original vendor GUI integrated in RAW Control Room

**Implementation committed on branch feature/raw-v564-native-vst3-host.** No real two-machine verification yet. Prior operator confirmed Mac controls the original Bettermaker and actual hardware in V568; that is the critical milestone. This update changes the display/branding and attempts to improve the user experience, but still uses JPEG-over-SSH and is **NOT 30/60 FPS video**.

## What was implemented
1. The RAW Control Room screen in the existing Mac/Windows Electron client mounts a native hardware section **above** the virtual pluginHost. When the explicit remote test environment is enabled, use `Connect Studio` to see the **original VST3 vendor window image** inside RAW itself. Separate viewer remains available as fallback.
2. Mac RAW→Windows via existing SSH tunnel on port 7099 and per-run token; Windows original vendor EditorHost process controls the physical Bettermaker. Real vendor GUI is never reimplemented in React/Canvas.
3. Windows EditorHost window branding opt-in `RAW_V569_BRANDED_HOST=1`: after RAW V566 launches original plugin, a small PowerShell helper waits for its real top-level HWND, changes title to `RAW - Remote Audio Workstation`, sizes it to roughly 1260×880 **clamped to current monitor working area**, centers it and removes the ordinary resize/maximize chrome. Different screen sizes may result in different fixed size. Exact physical VST3 content bounds must be verified manually. No modifications to Steinberg SDK or vendor binaries.
4. V568 persistent PowerShell capture worker remains optional via `RAW_V568_PERSISTENT_WORKER=1`. UI refresh uses request-completion based best-effort ~450ms rather than relying on a strict frame-rate. This is a feasibility pilot, not fluid video.

## Windows Studio (PowerShell A)
Quit previous RAW and close its native EditorHost process, then:
```powershell
cd C:\remote-audio-workstation-v564
git pull --ff-only
node --test tests/raw-v569-embedded-native-editor.test.cjs tests/raw-v568-native-worker.test.cjs tests/raw-v567-remote-native-pilot.test.cjs tests/raw-v566-native-pilot.test.cjs
$env:RAW_V566_NATIVE_PILOT="1"
$env:RAW_V569_BRANDED_HOST="1"
npm start
```
From RAW menu `RAW Native VST3 Pilot > Open Original Bettermaker (LOCAL TEST)`. Expect native Window title `RAW - Remote Audio Workstation` and non-resizable window; make sure entire original vendor plugin is visible; if not, report Windows screen resolution and screenshot. Keep it visible and unobscured. Our server captures the visible rect, NOT a standalone hidden frame buffer.

## Windows Studio (PowerShell B)
Stop the previous V567/V568 service (Ctrl+C); start on same port with NEW private token:
```powershell
cd C:\remote-audio-workstation-v564
$env:RAW_V567_REMOTE_PILOT="1"
$env:RAW_V568_PERSISTENT_WORKER="1"
$bytes=New-Object byte[] 32
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$env:RAW_V567_TOKEN=([Convert]::ToBase64String($bytes)).TrimEnd('=').Replace('+','-').Replace('/','_')
Write-Host "PRIVATE MAC TOKEN:" $env:RAW_V567_TOKEN
node raw-v567-studio-server.cjs
```

## Mac client
Leave the working SSH tunnel `ssh -N -o ExitOnForwardFailure=yes -L 7099:127.0.0.1:7099 rawssh@192.168.1.103` running in its own terminal. If tunnel is absent, open it with the current real LAN Windows SSH address/user.

Quit Mac RAW fully via Cmd+Q, then run in second Terminal:
```bash
cd ~/RAW-v566-test
git pull --ff-only
node --test tests/raw-v569-embedded-native-editor.test.cjs tests/raw-v568-native-worker.test.cjs
export RAW_V567_REMOTE_PILOT=1
read -s "RAW_V567_TOKEN?Paste new secret from Windows: "
export RAW_V567_TOKEN
echo
curl -fsS -H "Authorization: Bearer $RAW_V567_TOKEN" http://127.0.0.1:7099/status
npm start
```
Click **Control Room** in RAW app, find **RAW · Original Bettermaker VST3**, click **Connect Studio**, interact with the real vendor GUI within RAW. If you do not see the panel check the env and the new Git revision; do not launch the separate viewer unless using it as a fallback.

## Critical safety and limitations
- Operate knobs only with muted/low-volume safe studio routing.
- The special Windows `RAW - Remote Audio Workstation` window is STILL the vendor EditorHost process, despite the branding. This is expected: the studio hosts vendor plugin, client embeds its remote view in RAW.
- Title and fixed sizing are Win32 HWND pilot changes and could be ignored/reverted by the vendor SDK; verify on Windows, no claim of proven behavior.
- Network is SSH+loopback token ONLY, not public internet, lacks production lease/rental controls.
- Still snapshots: not native 30–60 FPS WGC/WebRTC video, so some lag is expected.
- Actual Studio Audio Engine with interface ASIO/CoreAudio analog hardware I/O and lossless rendered WAV is NOT implemented. Mac audio streaming not implemented.
- Previous V567 standalone viewer and V566 local menu remain available as rollback.
