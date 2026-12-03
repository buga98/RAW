"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const load=file=>fs.readFileSync(path.join(__dirname,"..",file),"utf8");
test("V570 native plugin host starts content-fit, DPI aware and stays resizable",()=>{
 const ps=load("scripts/raw-v569-brand-editorhost.ps1");
 assert.match(ps,/SetProcessDpiAwarenessContext/);
 assert.match(ps,/SetWindowText\(\$hwnd,'RAW - Remote Audio Workstation'\)/);
 assert.match(ps,/\$width=\[Math\]::Min\(1310,/);
 assert.match(ps,/\$minimumWidth=\[Math\]::Min\(1260,/);
 assert.match(ps,/\$newStyle=\$style -bor/);
 assert.match(ps,/SetWindowPos/);
 assert.match(ps,/Start-Sleep -Milliseconds 350/);
 assert.doesNotMatch(ps,/\$newStyle=\$style -band/);
});
test("V570 Control Room scales remote image with aspect ratio and hides pilot on Windows host",()=>{
 const css=load("raw-v569-embedded-control-room.css");
 assert.match(css,/#rawV569Image\{[^}]*width:100%;height:auto/);
 const main=load("index.js"),panel=load("raw-v569-embedded-control-room.js");
 assert.match(main,/remotePilotEnabled:/);
 assert.match(panel,/!info\.remotePilotEnabled/);
});
