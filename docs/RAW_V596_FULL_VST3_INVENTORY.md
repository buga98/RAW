# RAW V5.96 — native Bettermaker VST3 parameter inventory

This is a **read-only discovery build**. It does NOT mean every parameter has been mapped to hardware, sent to Windows Studio, or proven to match the physical device.

## What changed
- The original Steinberg SDK EditorHost now queries `IEditController::getParameterCount` / `getParameterInfo` for all vendor-exposed VST3 parameters.
- RAW shows `ParamID`, plugin-reported title, step count, default normalized value, and live `performEdit` normalized and plain values.
- The V595 three-knob legacy pilot remains deliberately separate; this new inventory does not guess control names or forward unvalidated values to the V592 3-param API.
- No vendor Bettermaker binary ships in this installer; an official licensed installation is required.

## Test on CLIENT Windows PC
1. Keep the existing V592 VPS relay and Windows Studio bridge available for later transport tests. The inventory itself is local and does not need them.
2. Install V596 under its distinct app ID.
3. Open Control Room > original Bettermaker editor.
4. Read the `V596 · INVENTURA SVIH ORIGINALNIH VST3 PARAMETARA` panel: it should list all exposed parameters, not just EQ1.
5. Turn each control individually in the **original VST3 editor** and verify matching `ParamID` and changing normalized values. Copy diagnostic table using Select/Copy; do not include tokens.
6. Confirm plugin identity/version, whether a control is read-only, discrete, or continuous, and plugin-displayed units.

## Further work needed for exact end-to-end remote control
1. Create a versioned per-plugin identity fingerprint and full ParamID lookup; reject unknown plugin versions instead of guessing.
2. Define authenticated studio-session-bound protocol carrying `ParamID` and original **normalized value**, not Hz or other hand-estimated units. Coalesce UI motion; preserve final value.
3. Studio-side host must instantiate the identical plugin/controller and apply the parameter through proper VST3 controller/component APIs, with ACK/readback. The existing V592 bridge **only logs** three legacy parameters; it does not apply VST3 or USB writes.
4. Compare plugin GUI, Studio host state and physical USB device for every required parameter. Do not label `verified` before actual hardware readback and repeatable tests.
5. Rotate the V591 Studio token disclosed in chat before production-connected tests.

## Verified manual observation (operator)
`ParamID 634049235` original reported frequencies and captured plain:
50 Hz -> 0.0862745; 100 -> 0.266667; 150 -> 0.458824; 200 -> 0.607843; 250 -> 0.725490; 300 -> 0.815686; 350 -> 0.882353; 400 -> 0.937255.
Endpoint normalized range 0..1; exact endpoint frequencies still unknown.
These points show that a simple global affine fit is inaccurate; they do not prove interpretation or full hardware equivalence.
