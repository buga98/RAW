# RAW V5.68 — persistent native GUI transport (experimental)

The V567 prototype has been reported working for Windows-to-Mac visual synchronization. **This release improves the transport and pointer handling; it does not yet prove physical Bettermaker control from Mac.**

## Changes
- Windows: **one persistent PowerShell capture worker** instead of starting one Windows PowerShell process for every frame or pointer action; the worker invokes only the specific visible `editorhost.exe` window.
- Mac and Windows clients: refresh interval changed from ~1100 ms to ~450 ms (best effort, actual refresh depends on CPU/screen capture/SSH).
- Mac: retain the last real pointer position for mouse-up, on blur and disconnect.
- Original RAW V567 service and SSH port 7099 remain, with an opt-in switch `RAW_V568_PERSISTENT_WORKER=1`. Switch off to revert without reverting the code.
- Native source VST3 UI is **not modified or replaced**. Remote viewer keeps RAW branding.

## Upgrade Windows

First stop **only** the old Studio Server process with Control-C in its PowerShell window; do not close RAW or the open original Bettermaker `EditorHost` plugin window. Then:

```powershell
cd C:\remote-audio-workstation-v564
git pull --ff-only
node --test tests/raw-v568-native-worker.test.cjs tests/raw-v567-remote-native-pilot.test.cjs tests/raw-v566-native-pilot.test.cjs
$env:RAW_V567_REMOTE_PILOT="1"
$env:RAW_V568_PERSISTENT_WORKER="1"
# Reuse the already configured, still-private RAW_V567_TOKEN only if it exists in this PowerShell.
# If missing or previously exposed, create a NEW token and copy it privately to the Mac.
$bytes=New-Object byte[] 32
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$env:RAW_V567_TOKEN=([Convert]::ToBase64String($bytes)).TrimEnd('=').Replace('+','-').Replace('/','_')
Write-Host "Copy new RAW V568 token to your own Mac:" $env:RAW_V567_TOKEN
node raw-v567-studio-server.cjs
```

Look for `RAW V568 persistent native window worker enabled` and the private service on `127.0.0.1:7099`. The plugin must remain running **in the interactive Windows desktop session** and unobscured. No inbound firewall changes.

## Upgrade Mac
Close the Mac RAW app fully (Cmd+Q). Keep the existing SSH terminal running:
```bash
ssh -N -o ExitOnForwardFailure=yes -L 7099:127.0.0.1:7099 rawssh@192.168.1.103
```
If already connected, don't run a duplicate tunnel. Use correct Windows SSH IP/user if changed.

Mac terminal in `~/RAW-v566-test`:
```bash
cd ~/RAW-v566-test
git pull --ff-only
node --test tests/raw-v568-native-worker.test.cjs tests/raw-v567-remote-native-pilot.test.cjs
export RAW_V567_REMOTE_PILOT=1
read -s "RAW_V567_TOKEN?Paste new token from Windows: "
export RAW_V567_TOKEN
echo
curl -fsS -H "Authorization: Bearer $RAW_V567_TOKEN" http://127.0.0.1:7099/status
npm start
```
Open Mac menu `RAW Remote Studio > Open Original Bettermaker Remote Viewer (LOCAL TEST)`, then `Connect`. Observe that Windows changes show up faster. With no loud audio signal, carefully test Mac click -> Windows original plugin -> physical hardware, then drag and release.

## Rollback
Stop Windows Studio Server (Control-C), then restart without the persistent worker:
```powershell
$env:RAW_V568_PERSISTENT_WORKER="0"
$env:RAW_V567_REMOTE_PILOT="1"
node raw-v567-studio-server.cjs
```
Use the same token configured in that PowerShell and keep the existing SSH tunnel.

## Limitations
Proof-of-concept **visible desktop window capture**, not background capture or commercial multiuser handling; other overlaid windows may appear if EditorHost is covered. It is not a general desktop remote tool, and it cannot control arbitrary windows or keyboard input. LAN/WAN access blocked by loopback bind; access also requires bearer token and SSH tunnel. Do not expose port 7099 publicly. No real-time audio, analog print/monitoring, hardware lease, input focus guarantee, VST3 internal parameter-state API, or native EditorHost title/minimum-size customization yet.

The next architecture milestone should move native VST3 parameter read/write + programmatic hardware state into a structured authenticated Studio Control protocol, and separately implement sound-card routing/analog recording.
