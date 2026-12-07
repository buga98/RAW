# RAW V5.97 — universal original VST3 parameter transport (PILOT)

## What is actually implemented
- Original Bettermaker VST3 GUI on Windows client (same V596 native EditorHost).
- Enumeration of every controller-reported ParamID and live capture of real original-plugin edits.
- Explicit ARM enables transport of any discovered ID as `{id,normalized,seq,source:"original-bettermaker-vst3"}` over HTTPS.
- Concurrent legacy V592 lane preserved. V597 routes use the **same existing Nginx /v592/** reverse proxy and Node port 7120, as `/v592/v597/{client/command,studio/next,studio/reply}`.
- Separate read-only V597 Windows Studio receiver proves exact numeric receipt and ACK. No screenshots, no remote mouse, no Hz guessing.
- Old hand-drawn Bettermaker visuals hidden from V597 Control Room; assets retained for rollback.
- This is NOT a studio-side VST3 parameter writer, nor Bettermaker USB command control. Receiving in Studio is NOT physical state readback.

## Deployment — requires manual administrator action
**Rotate the previously disclosed Studio token on the VPS and on Windows Studio BEFORE remote tests. Never paste tokens into chats or logs.**

VPS: copy `raw-v597-vst3-contract.cjs` next to existing `raw-v592-standalone-relay.cjs`, and deploy the V597 version of the latter from this branch to the existing `/home/luka/raw-v592-data` directory. Back up the current V592 script first. Restart the V592 Node relay ONLY after both files are in place and the client/studio private tokens are configured. The existing Nginx `location ^~ /v592/` routing to `127.0.0.1:7120` remains unchanged. Do NOT start a second listener on port 7120.

Windows Studio: copy `raw-v597-windows-studio-receiver.cjs` and `raw-v597-vst3-contract.cjs` from this branch into a dedicated folder. Set `RAW_V591_RELAY_URL=https://raw.lineaplusdev.com`, set a rotated `RAW_V591_STUDIO_TOKEN` in the local process, and run:
`node .\\raw-v597-windows-studio-receiver.cjs`

Client: install the V597 NSIS build, use valid private client token, open Control Room > original Bettermaker > ARM. Every original vendor edit from a discovered ParamID will be sent after previous ACK; redundant intermediate values coalesce. Studio should print `RAW_V597_STUDIO_RECEIVED vendorParamID=... normalized=...`.

## Next technical requirement (before claims of 100% remote hardware control)
Implement Studio original-VST3 host with a synchronized controller/component parameter input queue. It must validate plugin class identity and full ParamID manifest, invoke the native host's VST3 automation APIs on the correct UI/audio threads, return genuine controller readback, and separately verify USB hardware state with the device physically connected. The standard Steinberg EditorHost example does not automatically implement this.

Security hardening before production: session-bound studio lease, per-user authorization, replay protection, rate limits, plugin identity/version matching, least-privilege tokens, and startup persistence (systemd).
