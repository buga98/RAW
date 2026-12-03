# RAW V5.67 — first native Bettermaker remote viewer on Mac (experimental)

**Status:** implementation committed; Windows+Mac physical end-to-end testing is REQUIRED. This is a private local pilot, not production service. No analog audio.

Windows hosts the licensed original Bettermaker VST3 inside the user-verified native `editorhost.exe`. The built-in PowerShell screen-capture helper takes JPEG screenshots of the **visible native EditorHost window** and sends bounded left-mouse events to that window. The Node service binds only to `127.0.0.1:7099`, requires a random 32+ character token, and has no WAN/LAN listener. An SSH local port forward connects Mac's `127.0.0.1:7099` to Windows's `127.0.0.1:7099`. Mac RAW Electron menu opens a RAW-branded native remote viewer window. The remote plugin is the actual vendor GUI image, not a reconstruction.

This prototype captures the **visible Windows screen rectangle**, so the original EditorHost must be in front, unobstructed, and not minimized. Do not display secrets over it. Only one trusted operator; never expose port 7099 to LAN or Internet, and never send the token to strangers. Not suitable for commercial sessions until access leases, cryptographic session binding, hardened input isolation and reliable video transport are implemented.

## On Windows (studio machine)

First close Cubase and Cantabile. Close any previous standalone EditorHost before starting a fresh one from RAW.

PowerShell **Window A**:
```powershell
cd C:\remote-audio-workstation-v564
git pull --ff-only
node --test tests/raw-v567-remote-native-pilot.test.cjs tests/raw-v566-native-pilot.test.cjs
$env:RAW_V566_NATIVE_PILOT="1"
npm start
```
In RAW top menu select `RAW Native VST3 Pilot > Open Original Bettermaker (LOCAL TEST)`. Keep plugin editor visible and in front. USB Bettermaker attached.

PowerShell **Window B**: create a fresh temporary secret:
```powershell
cd C:\remote-audio-workstation-v564
$env:RAW_V567_REMOTE_PILOT="1"
$bytes=New-Object byte[] 32
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$env:RAW_V567_TOKEN=([Convert]::ToBase64String($bytes)).TrimEnd('=').Replace('+','-').Replace('/','_')
Write-Host "COPY THIS TOKEN ONLY TO YOUR OWN MAC:" $env:RAW_V567_TOKEN
node raw-v567-studio-server.cjs
```
Keep this process running. Expect `RAW V567 private studio pilot at 127.0.0.1:7099`. No Windows Firewall inbound rule required; do not open port 7099 publicly.

## On Mac (remote user)

Terminal **Window A**: open SSH tunnel (replace the LAN IP and user with the actual Windows SSH user if different):
```bash
ssh -N -o ExitOnForwardFailure=yes -L 7099:127.0.0.1:7099 rawssh@192.168.1.103
```
Leave that terminal open. SSH login working doesn't imply viewer ready; Windows studio service must also run.

Terminal **Window B**: start RAW:
```bash
cd ~/RAW-v566-test
git pull --ff-only
node --test tests/raw-v567-remote-native-pilot.test.cjs
export RAW_V567_REMOTE_PILOT=1
export RAW_V567_TOKEN='PASTE_THE_EXACT_TOKEN_FROM_WINDOWS_HERE'
npm start
```
In Mac RAW top menu choose `RAW Remote Studio > Open Original Bettermaker Remote Viewer (LOCAL TEST)`, then click `Connect`. The original Windows plugin should appear. Click/drag knobs, compare physical Bettermaker in Windows studio. If test fails, report exact `Connection` status and PowerShell B terminal output. Avoid moving the original Windows plugin during drag tests.

Run the connection test from Mac Terminal B before starting RAW if needed:
```bash
curl -fsS -H "Authorization: Bearer $RAW_V567_TOKEN" http://127.0.0.1:7099/status
```

**Shutdown:** close remote viewer; stop Mac SSH via Control-C; stop Windows studio server via Control-C; close EditorHost with Windows RAW menu. Tokens are ephemeral per test and not stored in files.

## Not delivered in V567
- Title/minimum-size customization for the *native Steinberg EditorHost* window; viewer itself uses `RAW - Remote Audio Workstation`.
- Efficient video streaming, keyboard controls, handling occlusion/minimization, session leases, multiple customers, audio interface routing, real-time monitoring/print/export, billing, production security hardening.
- macOS studio hosting is a separate adapter, though Mac and Windows RAW clients can share the future protocol.
- Existing V563 bridge has not been changed.

## Engineering caveat

PowerShell is started per screenshot or input event. Performance may be low, with noticeable latency. This is strictly a first end-to-end functional feasibility pilot, not the finished remote GUI engine.
