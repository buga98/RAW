"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const load=file=>fs.readFileSync(path.join(__dirname,"..",file),"utf8");
test("V579 native floating plugin host uses vendor DPI/size and stays on screen",()=>{
 const ps=load("scripts/raw-v569-brand-editorhost.ps1");
 assert.match(ps,/ValidateSet\(\x27bettermaker\x27,\x27ngBusComp\x27,\x27ngTubeComp\x27\)/);
 assert.match(ps,/SetWindowText\(\$hwnd,'RAW - Remote Audio Workstation'\)/);
 assert.match(ps,/Screen\]::FromHandle\(\$hwnd\)\.WorkingArea/);
 assert.doesNotMatch(ps,/\$minimumWidth/);
 assert.match(ps,/SWP_NOSIZE/);
 assert.match(ps,/SetWindowPos/);
 assert.match(ps,/ShowWindowAsync/);
 assert.doesNotMatch(ps,/\$newStyle=\$style -band/);
});
test("V570 Control Room scales remote image with aspect ratio and hides pilot on Windows host",()=>{
 const css=load("raw-v569-embedded-control-room.css");
 assert.match(css,/#rawV569Image\{[^}]*width:100%;height:auto/);
 const main=load("index.js"),panel=load("raw-v569-embedded-control-room.js");
 assert.match(main,/remotePilotEnabled:/);
 assert.match(panel,/!info\.remotePilotEnabled/);
});
