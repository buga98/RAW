"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..");
const read=name=>fs.readFileSync(path.join(root,name),"utf8");
test("V571 runtime reports remote pilot and platform without exposing secret",()=>{
 const main=read("index.js");
 assert.match(main,/runtimePlatform:process\.platform/);
 assert.match(main,/remotePilotEnabled:/);
 const block=main.slice(main.indexOf('ipcMain.handle("raw-runtime-info"'),main.indexOf('ipcMain.handle("raw-restore-login-focus"'));
 assert.doesNotMatch(block,/RAW_V567_TOKEN\s*[,}]/);
});
test("V571 missing Mac token is a clear local-only setup message, with no dangling IPC",()=>{
 const js=read("raw-v569-embedded-control-room.js");
 assert.match(js,/if\(!r\.remotePilotEnabled\)\{/);
 assert.match(js,/Mac studio connection not configured/);
 assert.match(js,/rawV569Connect"\)\.disabled=true/);
 assert.match(js,/RAW_V567_TOKEN/);
 assert.match(js,/runtimePlatform==="win32"/);
});
