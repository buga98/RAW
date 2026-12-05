# RAW V5.92 — Data-only Bettermaker parameter bridge (isolated development branch)

## Architectural decision
The RAW client renders its own interactive Bettermaker UI locally. No screenshots, JPEG frames, mouse coordinates, AnyDesk control, or remote desktop APIs travel on the new V592 parameter path.

```
RAW local knob (eq1Gain) → main-process IPC → authenticated HTTPS parameter command
→ Contabo VPS V591 relay (V592 allowlist) → Windows outbound V592 bridge
→ Windows loopback :7122 V592 agent → verified native VST3 parameter adapter
→ actual Bettermaker device → hardware/host readback → acknowledged RAW UI
```

**Status: development scaffold and network tests complete, NOT actual physical hardware write.** The final VST3 adapter is not implemented. V592 explicitly responds `VST3_ADAPTER_UNAVAILABLE` until a manufacturer/host parameter mapping and real readback are verified.

## Implemented code
- `raw-v592-parameter-contract.cjs`: strict allowlist for local Bettermaker `eq1Gain` (-15..15 dB), `eq1Freq` (22..475 Hz), `eq1Q` (0.2..7); values originate in RAW UI and **these limits are NOT yet proven as vendor VST3 automation ranges**. No pointer/frame or arbitrary actions.
- `raw-v592-parameter-client.cjs`: sends JSON via authenticated HTTPS without screens or mouse positions; fails closed unless Studio confirms exactly the value/parameter/sequence.
- `raw-v591-vps-control-relay.cjs` (branch-only extension): forwards validated `/v592/parameter` jobs using existing authenticated V591 long-poll channel.
- `raw-v592-windows-parameter-bridge.cjs`: outbound Windows bridge for **only** V592 parameter jobs. V591 image/pointer jobs are rejected.
- `raw-v592-studio-parameter-agent.cjs`: localhost-only authenticated serialization. It only returns verified if adapter confirms exact value and actual readback. The standalone agent uses port 7122.
- `raw-v592-vst3-parameter-adapter.cjs`: explicitly unimplemented secure hardware boundary; no guessing numerical VST3 ParamIDs or falsely claiming a GUI click as verified manufacturer API.
- Main process/preload `raw-v592-parameter-command` IPC, local knob events, `raw-v592-local-parameter-ui.js` status indicator. UI responds locally immediately, sends last pending value while network busy, and labels pending vs readback.
- Tests `tests/raw-v592-parameter-data.test.cjs` run on CI.

## What is NOT done
1. Enumerate the genuine Bettermaker VST3 automation parameters in the original plugin / host and map RAW model controls to real vendor ParamIDs and normalized/plain conversions.
2. Implement native VST3 controller adapter with authenticated, serial, session-locked write and physical readback. The native VST3 UI already running is not equivalent to a parameter API.
3. Prove a true physical Bettermaker reacts (not merely a local preview or simulated adapter).
4. Replace HTTP long polling with duplex WebSocket transport, add lease/owner authorization, command coalescing & realtime latency benchmarks, reconnect state reconciliation, device lock.
5. Produce V592 remote Windows installer; existing V591 installer is the screenshot test and **does not enable V592**.
6. Rollout on VPS and Windows Studio; original working V591 processes remain untouched.

## How to verify current development code
```bash
node --test tests/raw-v592-parameter-data.test.cjs tests/raw-v591-vps-native-control.test.cjs
```
Do not run `raw-v592-windows-parameter-bridge.cjs` alongside the current V591 Windows bridge: both poll the same `/v591/studio/next` and will conflict. No deployments or running service changes have been performed.

## Test-mode opt-in (AFTER adapter implemented and reviewed)
RAW client must have `RAW_TEST_MODE=1`, `RAW_V592_PARAMETER_PILOT=1`, `RAW_V591_RELAY_URL=https://raw.lineaplusdev.com`, `RAW_V591_CLIENT_TOKEN` set privately, and run source Electron client with a secure token; plugin UI emits `eq1Gain` changes via `raw-v592-local-parameter`. Studio must have V592-aware VPS relay, separate Windows :7122 agent and V592 outbound bridge. Do not copy tokens into code, public repo or chat.

## Release gate
A valid V592 physical acceptance requires both: (a) VST3 editor AND physical panel responds to the requested RAW value; (b) independently read back the same parameter from actual original VST3/hardware. Simulated tests alone do not satisfy either condition. Never label value `verified` solely on relay delivery.
