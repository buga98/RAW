# RAW V5.66 — Open ORIGINAL Bettermaker from RAW (Windows studio local pilot)

The user-confirmed Steinberg `editorhost.exe` pilot now works. V566 wires this **compiled executable** to an optional, local-only menu in the existing RAW Electron desktop.

### How to test on the Windows studio computer
1. Close Cubase, Cantabile, and the standalone EditorHost window from V565 to prevent competing access to the same USB hardware.
2. In **PowerShell**:
```powershell
cd C:\remote-audio-workstation-v564
git pull --ff-only
node --test tests/raw-v566-native-pilot.test.cjs
$env:RAW_V566_NATIVE_PILOT="1"
npm start
```
3. In the RAW application's **menu bar**, click **RAW Native VST3 Pilot** → **Open Original Bettermaker (LOCAL TEST)**.
4. The official VST3 EditorHost launches a **separate native window** with the **original vendor GUI**. Turn one plugin knob and check physical hardware readback, then turn the hardware knob and confirm GUI readback.
5. The same menu offers **Stop RAW Pilot Host**. Exit and restart RAW with `Remove-Item Env:RAW_V566_NATIVE_PILOT` to return to the ordinary safe local UI.

### Important limitations and boundaries
- This is not yet remotely rendered inside RAW on Mac or Windows; the original GUI currently opens in a **native window at the studio Windows machine**.
- This is NOT a production studio host, does not route analog audio, does not record/export a hardware print, and has **no WAN network listener or public hardware control**.
- Only enabled when RAW_TEST_MODE=1, Windows platform, explicit `RAW_V566_NATIVE_PILOT=1`, non-packaged desktop-beta context, and when expected local EditorHost + original vendor plugin both exist.
- No arbitrary command, binary, script, path or plugin name can be provided by the renderer. No new IPC exposed.
- No vendor binaries are committed or bundled; they remain installed in their native locations.
- Avoid launching the pilot while Cubase or Cantabile owns the same physical device.

### Next milestone: V567
Implement a hardened studio host service with native window capture at the studio, authorized session leases, and bounded, audited remote pointer/keyboard control. The client should render the captured vendor editor, not duplicate it. Do not equate opening an editor window with completed authenticated remote control.
