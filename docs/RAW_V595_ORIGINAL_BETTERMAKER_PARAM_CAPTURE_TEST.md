# RAW V5.95 — ORIGINAL BETTERMAKER VST3 LIVE → WINDOWS RECEIVER

## Verified prior to this branch
- V592 numeric transport from two real Windows PCs through the Contabo VPS to Windows Studio was verified (RAW_V592_RECEIVED eq1Freq 131,128,...121).
- V594 Windows client opened an ORIGINAL Bettermaker VST3 editor with installed vendor plug-in and bundled Steinberg SDK EditorHost. User manually verified.

## V595 native capture
- Official Steinberg SDK `editorhost.cpp` is patched at *build time* to attach the actual `IComponentHandler` (using `--componentHandler`), acknowledge edits, and emit `RAW_V595_EDIT <ParamID> <normalized> <plain>` for actual vendor UI `performEdit` callbacks.
- Only a parsed, finite numeric tuple is passed into Electron. No screenshots, pointers, microphone or audio streaming.
- The RAW Control Room shows **V595 ORIGINALNI VST3 → WINDOWS STUDIO (TEST)**. User chooses a specific target control (EQ1 FREQ, GAIN or Q), selects ARM and moves precisely that knob in the *original vendor VST3 editor*. The first callback pins the true host ParamID for that session.
- The observed vendor plain value is validated and snapped to the existing V592 small allowlist. If vendor scale/range differs, the command FAILS CLOSED and the UI explicitly says nothing was sent. It does NOT silently invent conversion.
- When valid the existing IPC `parameterV592` and V592 VPS relay/Studio bridge deliver the numeric command to Windows Studio. Existing PowerShell should log `RAW_V592_RECEIVED`.
- **This pilot does not yet write commands from Studio receiver to studio VST3 or to the physical Bettermaker**. Studio log proves receipt only.

## Test with existing Windows Studio bridge
On Windows Studio machine, KEEP already working bridge running:
```powershell
cd C:\remote-audio-workstation-v592-data
node .\raw-v592-windows-parameter-bridge.cjs
```
If existing bridge is already running, do not start a second copy.

On the other Windows client, install separate V595 setup, enter same existing V591 CLIENT token; go Control Room and click **OTVORI ORIGINALNI BETTERMAKER**. In the new V595 test block:
1. Pick EQ1 FREQ.
2. Click ARM.
3. Move ONLY EQ1 FREQ in the vendor VST3 editor.
4. Watch V595 status and Windows Studio PowerShell `RAW_V592_RECEIVED`.
5. If V595 says `izvan V592 ... raspona`, report **exact displayed value and ParamID**, do not assume success or attempt wider remapping without calibration.
6. Click STOP before adjusting another vendor control.
7. For EQ1 Gain/Q, repeat selection + ARM separately; each calibration is ephemeral to avoid cached incorrect mappings.
Do not paste any tokens or vendor binary to chat.

## User-facing distinctions
- V594 original plugin *opening* was verified by user.
- V595 native callback capture compiled + automated tests verifies code, but **real-world V595 VST3 callback receipt / network forwarding remains to be confirmed on the user's actual two PCs**.
- Hardware readback and physical knob control are UNVERIFIED.

## Security
Keep V591 and V592 existing deployments and install untouched. This is separate app ID/build; no server or firewall changes. No third-party original Bettermaker plugin in installer. Only official Steinberg SDK editorhost compiled and shipped.
