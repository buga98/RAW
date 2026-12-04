"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const read=n=>fs.readFileSync(path.join(__dirname,"..",n),"utf8");
test("V579 Windows RAW launches maximized and does not use OS kiosk fullscreen",()=>{
 const main=read("index.js");
 assert.match(main,/process\.platform==="win32" && process\.env\.RAW_V579_WINDOWED!=="1"/);
 assert.match(main,/win\.maximize\(\)/);
 assert.doesNotMatch(main,/win\.setFullScreen\(true\)/);
});
test("V579 Windows original VST3 is separate floating editor; Mac remote still has protected viewer",()=>{
 const js=read("raw-v569-embedded-control-room.js");
 const css=read("raw-v569-embedded-control-room.css");
 assert.match(js,/raw-v579-floating-mode/);
 assert.match(js,/Original VST3 editors open in separate floating Windows windows/);
 assert.match(js,/raw-studio-select-native-device/);
 assert.match(js,/nativeCommand\("switch",id\)/);
 assert.match(js,/kind:"frame"/);
 assert.match(css,/raw-v579-floating-mode/);
 assert.match(css,/#rawV569Image|\.raw-v569-canvas/);
 assert.match(js,/if\(windowsStudio\)\{/);
});
test("V583 vendor windows use monitored common size and position inside Windows work area",()=>{
 const ps=read("scripts/raw-v569-brand-editorhost.ps1");
 const native=read("raw-v566-native-pilot.cjs");
 assert.match(ps,/ValidateSet\('bettermaker','ngBusComp','ngTubeComp'\)/);
 assert.match(ps,/Screen\]::FromHandle\(\$hwnd\)\.WorkingArea/);
 assert.match(ps,/SWP_FRAMECHANGED/);
 assert.doesNotMatch(ps,/\$minimumWidth|\$minimumHeight|\$clampedWidth|\$clampedHeight/);
 assert.match(native,/"-DeviceId",deviceId/);
 assert.match(native,/focusActive/);
 assert.match(native,/raw-v579-focus-editorhost\.ps1/);
 const focus=read("scripts/raw-v579-focus-editorhost.ps1");
 assert.match(focus,/ProcessName -ne 'editorhost'/);
});
test("V579 every selected studio-chain device opens original floating VST3",()=>{
 const flow=read("raw-v573-studio-flow.js");
 assert.match(flow,/OPEN VST3 WINDOW/);
 assert.match(flow,/raw-studio-select-native-device/);
 assert.match(flow,/rawV578LocalStudio/);
});

test("V579 Windows-only launcher is independent of port 7099 and SSH token",()=>{
 const ps=read("scripts/raw-v579-start-windows.ps1");
 assert.match(ps,/RAW_V566_NATIVE_PILOT='1'/);
 assert.match(ps,/RAW_V567_REMOTE_PILOT='0'/);
 assert.match(ps,/RAW_V579_WINDOWED=/);
 assert.match(ps,/npm\.cmd start/);
 assert.doesNotMatch(ps,/RAW_V567_TOKEN\s*=|ssh\s+-|Get-NetTCPConnection/);
});

test("V579 native hardware workspace hides simulated rack unless explicitly requested",()=>{
 const js=read("raw-v569-embedded-control-room.js");
 const css=read("raw-v569-embedded-control-room.css");
 assert.match(js,/rawV579DigitalToggle/);
 assert.match(js,/raw-v579-native-layout/);
 assert.match(js,/raw-v579-show-virtual/);
 assert.match(css,/#plugin\.raw-v579-native-layout #pluginHost\{display:none!important\}/);
 assert.match(css,/\.raw-v579-show-virtual #pluginHost\{display:block!important\}/);
});

test("V579 Windows scans its own original VST3 installations without the Mac HTTP server",()=>{
 const pilot=read("raw-v566-native-pilot.cjs");
 const flow=read("raw-v573-studio-flow.js");
 assert.match(pilot,/if\(command==="inventory"\)/);
 assert.match(pilot,/raw-v573-native-inventory\.cjs/);
 assert.match(flow,/nativeStudioV576\("inventory"\)/);
 assert.match(flow,/remoteV567\(\{kind:"inventory"\}\)/);
});
