# RAW V5.70 — native Bettermaker window responsive resize / content-fit

**Experimental Windows native EditorHost pilot**, not a change to vendor VST3 binary.

## Changes
- Windows original editor title remains `RAW - Remote Audio Workstation`.
- Initial editor window size approximately `1310 × 825` device pixels, clamped to the available monitor work area, to better fit the original Bettermaker GUI (~1250px wide on the observed screenshot) without the large black unused region.
- The window is **resizable again**: Windows sizing border/maximize chrome preserved. Windows helper guards a minimum of approximately `1260 × 785` (clamped for smaller displays) to prevent cutting off the original controls.
- DPI-aware helper avoids Windows 125%/150% DPI virtualization causing unexpected oversized windows.
- Mac RAW Control Room image scales proportionally to container width: enlarge/shrink RAW app and view scales without distortion. Mouse hit positions remain normalized and match the current displayed rectangle.
- Fixed V569 regression: Windows-only RAW studio no longer tries to send unregistered remote IPC calls from Control Room (remote pilot panel only enabled on authorized client).
- Original V567/V568 SSH loopback transport remains available, no token/port changes.

## Known limitations
A third-party VST3 GUI does not necessarily offer arbitrary responsive layout or editor zoom. Here **the RAW client image scales responsively** and **Windows host window resizes within guarded limits**, but the original Bettermaker GUI itself may stay at its vendor-defined pixel dimensions when the native host is enlarged. Large Windows host dimensions may reveal blank background because the plugin itself cannot reflow. True plugin UI zoom or clean host integration requires VST3 editor scale support / dedicated C++ native host, not stretching arbitrary Win32 windows.

Minimum window size is enforced by a small 350ms monitoring pilot (may briefly jump while resizing), not by native `WM_GETMINMAXINFO`. Production version should implement the latter in the actual native host. DPI window geometry should be verified on 100%, 125%, 150% Windows scaling.

## Windows update
Close existing RAW and EditorHost fully (the new branding applies on next EditorHost launch). **Do not stop the separate V568 Studio Server or the Mac SSH tunnel** if working.
```powershell
cd C:\remote-audio-workstation-v564
git pull --ff-only
node --test tests/raw-v570-responsive-host.test.cjs tests/raw-v569-embedded-native-editor.test.cjs tests/raw-v568-native-worker.test.cjs
$env:RAW_V566_NATIVE_PILOT="1"
$env:RAW_V569_BRANDED_HOST="1"
npm start
```
From `RAW Native VST3 Pilot > Open Original Bettermaker (LOCAL TEST)`. Expect content-fit window, RAW branding, resizable borders; try dragging from right/bottom and reducing only as allowed.

## Mac update
Fully quit RAW (Cmd+Q). Keep existing SSH tunnel on port 7099 and current matching private token in same terminal environment:
```bash
cd ~/RAW-v566-test
git pull --ff-only
node --test tests/raw-v570-responsive-host.test.cjs
export RAW_V567_REMOTE_PILOT=1
# If not already set, export the SAME private current RAW_V567_TOKEN (not a previously shared token).
npm start
```
In RAW Control Room click `Connect Studio`, then resize the RAW window. Original vendor GUI should scale proportionally within the RAW layout. No new token needed unless the original has been exposed.

If branded native Windows window isn't resized, check that `RAW_V569_BRANDED_HOST=1` was set before `npm start` and that the Bettermaker was opened by RAW, not separately with the official EditorHost.exe.
