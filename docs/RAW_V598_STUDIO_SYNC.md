# RAW V5.98 — original Bettermaker VST3 Studio state synchronization

## What was observed
- Client original vendor GUI changes (e.g. 430 Hz).
- V597 authenticated VPS transport reaches Windows Studio (logged `RAW_V597_STUDIO_RECEIVED`).
- Studio original Bettermaker vendor GUI can stay at a different value (e.g. 132 Hz).
- V597 incorrectly accepted any successful VST3 setter result even when controller readback differed.

## Changes in V598
- Preserve every original VST3 ParamID and normalized value, no handmade EQ widget or guessed Hz mapping.
- Studio native EditorHost invokes `setParamNormalized` on its UI thread, gets `getParamNormalized`, and calls the original vendor `getParamStringByValue`.
- After changing the controller, native host issues a Windows redraw of its own plugin windows (this may help stale repaint but cannot force a manufacturer plugin to synchronize if it doesn't support external VST3 automation).
- Native host logs `RAW_V598_DISPLAY seq ParamID originalVendorFormattedText`.
- Studio receiver prints `RAW_V598_STUDIO_APPLY vendorParamID=... requested=... readback=... display=... matches=true|false code=...` for **each** incoming command.
- Marks command as successful **only** if both setter succeeds and controller readback agrees with requested normalized value (tolerance 1e-4). Mismatches are errors, never reported as hardware success.
- Client V598 distinguishes network acknowledgment, Studio controller setter result, original plugin display string, and verification errors.
- Existing V597 VPS relay works unchanged; do not redeploy or restart VPS for this test.
- Original hardware USB control and audio processor synchronization still require a physical on-device test.

## Install / test
1. Keep currently running V597 VPS relay on port 7120. No new VPS commands needed.
2. On **Windows Studio** stop old `start-raw-v597-studio.ps1` receiver with Ctrl+C, close the old Editor window, and ensure the old Node receiver is stopped. Keep old Studio folder for rollback.
3. Unpack `RAW-V598-Windows-Studio-Host.zip` to `C:\\RAW-Studio-V598`. Requires Node.js 22+ on Windows and the installed original Bettermaker VST3.
4. Run `powershell -ExecutionPolicy Bypass -File C:\\RAW-Studio-V598\\start-raw-v598-studio.ps1` and enter the **private Studio token matching VPS**. Do not send token in chat or screenshots. Rotate the previously exposed token before production.
5. On **client** install `RAW-V598-Original-Bettermaker-Live-Windows-x64-Setup.exe`, enter correct separate **CLIENT token**, open original Bettermaker, press ARM.
6. Move EQ1 L Frequency from low to high. Check the Studio PowerShell `RAW_V598_STUDIO_APPLY` lines. Compare `requested`, `readback`, `display`, and visually displayed original plugin frequency.
7. Test a gain, a bypass switch and PUL boost to verify **multiple** ParamIDs.

## Interpretation
- `RAW_V597_STUDIO_RECEIVED` alone = authenticated network receipt only.
- `RAW_V598_STUDIO_APPLY ... matches=true ... display=430_Hz` = the original VST3 controller agreed on the value and supplied its formatted string; still verify visually that GUI updated.
- `matches=false` or `VST3_SET_REJECTED` = controller rejected/misapplied value, **not fixed**; inspect vendor VST3 behavior.
- `matches=true` + `display=430_Hz` but GUI visually still says 132 Hz = original plugin view is not synced by a controller setter; further VST3 component/controller integration or vendor-specific plugin behavior must be investigated. UI repaint is not a guaranteed cure.
- No case proves that physical USB Bettermaker changed without the device connected and explicit readback.

## Important
The manufacturer plugin itself is NOT bundled; it must already be correctly installed on each Windows machine. This is a private test workflow, NOT production: session-bound studio lease and user auth, replay prevention, and transport rate limits are still required.
