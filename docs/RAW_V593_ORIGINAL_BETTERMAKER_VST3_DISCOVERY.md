# RAW V5.93 — Original Bettermaker VST3, not HTML replica

## Proven first
On 2026-12-05 the real RAW V5.92 Windows Client successfully sent `eq1Freq` values
131→128→127→...→121 over VPS to another Windows Studio Receiver.
**This proves numerical transport, not vendor VST3 automation or physical readback.**

## Manufacturer facts
- The Mastering Equalizer's original DAW plugin offers parameter automation and USB/HID interaction
  with the physical hardware (Bettermaker manufacturer site / MEQ manual).
- It is NOT proven that the plugin will open, stay active, or permit editing without a physical
  Bettermaker attached to the client's computer. Do not equate editor rendering with hardware access.
- Host automation ParamIDs, values, steps, normalized conversion and A/B semantics must be measured
  from the actual original vendor VST3, never copied from RAW HTML model defaults.

## Deliverables in this isolated branch
- `raw-v593-original-vst3-readiness.cjs` read-only Windows check: installed vendor VST3,
  existing native VST3 SDK EditorHost executable, and explicit unknown state of physical hardware.
- `raw-v593-vendor-param-map.cjs` rejects guessed vendor IDs and unverified value transforms.
  Parameters are translated only with host-enumerated IDs and exact observed conversion pairs.
- Dedicated tests and Windows CI workflow; does not change current Windows Studio Bridge or VPS.
- No vendor binaries included, copied, embedded, or redistributed.

## TEST A: Windows Studio computer (actual physical hardware)
Open a NEW PowerShell (do not stop working V591/V592 Studio processes):
```powershell
cd C:\remote-audio-workstation-v592-data
git fetch origin
git switch -c feature/raw-v593-original-vst3-host-discovery --track origin/feature/raw-v593-original-vst3-host-discovery
node .\raw-v593-original-vst3-readiness.cjs
```
This scanner is independent of running Studio and never attempts to change EQ settings.
If EditorHost is already built in a separate V566 worktree, the scanner reports
`originalVst3HostBuilt:false` in the new worktree. This is expected, and do NOT move
or copy unknown compiled binaries across machines without validating their origin.

## TEST B: Windows Client computer (no physical Bettermaker)
Install the genuine Bettermaker plugin ONLY through the manufacturer-approved installer,
subject to the vendor license. Never copy a .vst3 from the Studio computer as a shortcut.
Run the same read-only scanner from a separate cloned repository folder.

On the client, the acceptance test for the native editor is:
1. Genuine vendor VST3 installed.
2. Dedicated VST3 SDK `editorhost.exe` compiled and launched with approved original plugin path.
3. Original editor renders, exposes host parameters and allows automation without local hardware.
4. Plugin values change locally with no physical device (if supported).
5. Host parameter IDs and normalized/plain pairs are observed for `EQ1 Gain/Freq/Q`.

If step 3 or 4 fails because the plugin requires local USB/HID hardware, we must not
claim a native vendor editor on a remote unconnected client is workable. Consider vendor
authorization or a transparent remote-host fallback as an alternate *product design decision*,
not a fake 1:1 original plugin.

## REAL VST3 parameter gate (next integration)
The existing V566 EditorHost must be extended with SDK controller APIs:
- Enumerate `IEditController::getParameterCount`, `getParameterInfo(index)`,
  record actual `ParamID`, title, unit, stepCount, flags.
- For each identified parameter request/observe plugin host normalized value and
  `getParamStringByValue` / `normalizedParamToPlain`.
- Host programmatically applies a **known mapped** ParamID through valid VST3 host
  edit/automation semantics, honoring plugin threading and change notification,
  then re-reads plugin and hardware confirmation where supported.
- Write transport must remain a small authenticated numeric payload; no screenshot/pointer.
- Block access when lease/session not owned; no concurrent writers or automatic device reset.

This branch does NOT yet modify or build Steinberg's native C++ VST3 EditorHost.
Real vendor plugin integration awaits a native host extension and two-machine hardware tests.

## Diagnostic safety
Do not paste tokens, DAW license material, `.vst3` binaries, private installation paths, or
session metadata into public GitHub issues. Debug outputs intentionally omit credentials.
