"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const load=file=>fs.readFileSync(path.join(__dirname,"..",file),"utf8");
test("V583 native floating plugin host keeps DPI and adjusts all window sizes in working area",()=>{
 const ps=load("scripts/raw-v569-brand-editorhost.ps1");
 assert.match(ps,/SetProcessDpiAwarenessContext/);
 assert.match(ps,/SetWindowText/);
 assert.match(ps,/WorkingArea/);
 assert.match(ps,/SWP_FRAMECHANGED/);
 assert.match(ps,/ShowWindowAsync/);
 assert.match(ps,/SetWindowPos/);
 assert.doesNotMatch(ps,/\$minimumWidth|\$clampedWidth|1310/);
});
test("V570 Control Room scales remote image with aspect ratio and hides pilot on Windows host",()=>{
 const css=load("raw-v569-embedded-control-room.css");
 assert.match(css,/#rawV569Image\{[^}]*width:100%;height:auto/);
 const main=load("index.js"),panel=load("raw-v569-embedded-control-room.js");
 assert.match(main,/remotePilotEnabled:/);
 assert.match(panel,/!info\.remotePilotEnabled/);
});
