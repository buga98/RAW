# RAW V5.84 — Center every vendor window, mask initial EditorHost flash with a native loader

## Verified operator findings
V5.83: Bettermaker is correctly sized and centered, ngBusComp/ngTubeComp original VST3 editors open but may settle in upper-left; the Electron loader is visible but the first small EditorHost briefly flashes on top of it.

## Fix
1. The Windows helper formerly finished with `ShowWindowAsync($hwnd,9)` (**SW_RESTORE**) after placing a large centered window. For ngBusComp/ngTubeComp, SW_RESTORE can reload the previous normal window rectangle, undoing the centered `SetWindowPos`. V5.84 now performs all maximize/restore operations **first**, uses `SW_SHOW`, and applies its final center/resize position **three times** during initial vendor startup before acknowledging `RAW_EDITOR_READY`.
2. Previously saved upper-left layout coordinates are preserved but **not automatically restored**. All three native VST3 editor hosts now **start centered**. Set `RAW_V584_RESTORE_WINDOW_POS=1` before launch only if explicit per-device position recall is wanted.
3. Main Electron process now creates a temporary **topmost, non-focusable native BrowserWindow cover** before it launches/switches a selected original VST3. This loader is a separate Windows window, covering the startup region on the RAW monitor and (if different) the primary monitor, so a newly created original EditorHost should not visibly flash above the main RAW loader.
4. The cover has a built-in professional spinner, opens via the exact local static file `raw-v584-opening-cover.html`, has sandbox/context isolation, and no web/network IPC. It closes immediately on native helper readiness or failure, stops waiting if its owner RAW window closes, and has a 12-second maximum waiting window.
5. The original licensed EditorHost remains started **visible** (`windowsHide:false`), as proven reliable on Windows in V5.82. V5.81's invisible-VST3 regression must not return. Bettermaker, ngBusComp and ngTubeComp remain on the existing exact allowlist.

## Limitations
A separate always-on-top loader is a practical cover, NOT a change to the proprietary EditorHost executable. An external window given its own topmost priority or a vendor-specific focus override might occasionally still be visible above it. Completely preventing native splash creation requires a custom patch to C++ EditorHost window construction. The host still supports one native editor at a time and does not provide ASIO/audio processing chain integration.

## Test on Windows PC
Close RAW and the managed EditorHost before testing. Keep local modifications safe.

```powershell
cd C:\remote-audio-workstation-v564
git status --short
if (git status --porcelain) { git stash push -u -m "RAW backup before V584" }
git fetch origin feature/raw-v584-centered-no-flash-plugin-open
git switch -c feature/raw-v584-centered-no-flash-plugin-open FETCH_HEAD
git branch --show-current
node --test tests/raw-v584-centered-native-loader.test.cjs tests/raw-v583-unified-vst3-opening.test.cjs tests/raw-v581-bettermaker-ready-window.test.cjs tests/raw-v580-floating-editor-layout.test.cjs tests/raw-v579-fullscreen-floating-studio.test.cjs tests/raw-v570-responsive-host.test.cjs tests/raw-v566-native-pilot.test.cjs
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\raw-v579-start-windows.ps1
```

Manual acceptance:
- Bettermaker: click and watch that the only prominent loading window remains above the original small EditorHost until it is centered and enlarged. Then the loader disappears and original GUI is accessible.
- ngBusComp: no manual maximize, should finally appear **centered**, large; verify all original controls not just the outer frame.
- ngTubeComp: repeat. Then repeat switching across three devices.
- Confirm the cover does not remain stuck after an error/missing vendor plugin. Confirm taskbar and other apps are accessible immediately after opening completes.
- Monitor scaling 100%/125%, one and two monitors. For a wrong final position capture the original window and Windows resolution/scaling.
- If the VST3 window is obscured by the cover, use Alt+Tab after a few seconds. Do not change the VST3 installation or delete RAW preferences.

Automatic Node unit/contract tests verify the overlay lifecycle with an injected fake Win32 platform and review static PowerShell code; they do **not** prove original vendor GUI geometry on the studio hardware. Windows acceptance remains required.
