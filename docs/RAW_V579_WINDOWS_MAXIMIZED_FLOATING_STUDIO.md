# RAW V5.79 — Windows Maximized Studio + Professional Floating Original VST3 Windows

Decision: The user wants RAW as a single **maximized Windows master workspace**, original licensed Bettermaker MasteringEqualizer, WesAudio ngBusComp, and WesAudio ngTubeComp vendor VST3 editors in **separate floating native Windows** just like common DAW workflows. No duplicate JPEG screenshot image on Windows. The existing remote Mac original-editor viewer is retained unchanged as a separate test flow.

## Implemented
1. Windows main RAW Electron BrowserWindow `maximize()` at startup. This is intentionally maximized **not kiosk/system fullscreen**: taskbar, Alt+Tab, native plugin windows and window close controls remain available. Override for development with `RAW_V579_WINDOWED=1`.
2. Existing local native VST3 selector launches the exact allowlisted original licensed vendor binaries through the pre-built VST3 SDK EditorHost. New `scripts/raw-v569-brand-editorhost.ps1` uses each device ID for a professional title and moves the original HWND to the centre of its *working area*. It preserves the vendor-specified width, height, native internal zoom and controls; it no longer forces Bettermaker size or constantly overrides the user's manual resize.
3. Windows control room uses `raw-v579-floating-mode`: no local screenshot JPEG viewer or fake fit/zoom. Local VST3 editor remains a separate native window; "Close Plugin" and hardware switch work. Remote Mac still has the former protected V567/V568 screenshot and pointer control protocol.
4. Clicking an already selected device attempts to focus its original floating EditorHost via a **process-name/PID checked** local helper; Windows foreground security can block focus, in which case Alt+Tab works.
5. Studio Session each selected stage has `OPEN VST3 WINDOW`, which uses the native original vendor switch, not analog signal chain processing.
6. Windows original VST3 inventory can be scanned with the Electron main process locally, without any HTTP Studio Server.
7. Traditional virtual rack is hidden in Windows local native mode to declutter; the **Show Digital Demo Rack** button restores it, with no removal of digital features.
8. New `scripts/raw-v579-start-windows.ps1` launches only local RAW with native vendor plugin support, no private token, SSH or port 7099. The original `scripts/raw-v574-start-studio.ps1` remains for remote Mac local-test sessions.

## Test on Windows PC (NO Mac required)
Close previous RAW/Electron and any plugin EditorHost Windows (RAW automatically closes its own managed native host on exit). An existing Windows Studio Server listening on 7099 need not be shut down to run the new local-only script, though it's unnecessary for this test.

In PowerShell:
```powershell
cd C:\remote-audio-workstation-v564
git pull --ff-only
node --test tests/raw-v579-fullscreen-floating-studio.test.cjs tests/raw-v578-native-rack.test.cjs tests/raw-v576-windows-integrated-vendor-selector.test.cjs tests/raw-v574-vendor-preview.test.cjs tests/raw-v573-native-inventory.test.cjs
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\raw-v579-start-windows.ps1
```
Main RAW should fill the working desktop while keeping taskbar visible. Open `Mastering Control Room` and choose Bettermaker, ngBusComp, ngTubeComp from original VST3 controls. Each should open an independent vendor EditorHost window above RAW, with its own native vendor design and size. Clicking another device closes the prior managed host before opening another. Clicking the same device again requests that Windows focus it, if Windows permits. To close press `Close Plugin`. In Studio Session, select devices in demo chain and press `OPEN VST3 WINDOW`; this opens the selected vendor editor but does NOT change real physical I/O signal routing.

Press **Scan studio VST3 plugins**: three original VST3 files should be detected based on real previously observed installed names. This is only installation detection, not physical connectivity verification.

Under `Show Digital Demo Rack`, the legacy virtual test rack should appear when wanted. Test logins, demo wallet and demo chain separately from native VST3 hardware.

If original vendor UI exceeds the display, use *its own* zoom setting (WesAudio shows 100% in the header). RAW does NOT scale vendor pixels arbitrarily or guarantee the vendor supports Fit. On a smaller Windows screen some vendor-provided UI might remain taller/wider than usable area.

## Unchanged and open challenges
- Windows VST3 host is still an independent process, not an actual in-RAW/Cubase VST3 audio processing engine; one host active at a time for this local preview.
- Original WesAudio plugin GUI displays `Click to connect` until its physical hardware connection is configured; GUI presence isn't confirmation of connected physical processor.
- Test 3-device chain is simulated UI. No automatic physical patchbay/ASIO routing or multiple simultaneous vendor audio processors.
- Real remote analog print, monitoring, production wallet/lease and native low-latency remote GUI not implemented.
- Mac uses the existing token-authenticated client JPEG pilot as before.
- Actual Windows on-device acceptance is pending, even when CI passes.
