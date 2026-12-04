"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const source=name=>fs.readFileSync(path.join(__dirname,"..",name),"utf8");

test("V583 original vendor windows share a center-clamped 1250 by 840 target",()=>{
 const ps=source("scripts/raw-v569-brand-editorhost.ps1");
 assert.match(ps,/ValidateSet\('bettermaker','ngBusComp','ngTubeComp'\)/);
 assert.match(ps,/\$targetWidth=\[Math\]::Min\(\[Math\]::Max\(\$width,1250\)/);
 assert.match(ps,/\$targetHeight=\[Math\]::Min\(\[Math\]::Max\(\$height,840\)/);
 assert.match(ps,/\$screen\.Width-24/);
 assert.match(ps,/\$screen\.Height-24/);
 assert.match(ps,/SetWindowPos\(/);
 assert.match(ps,/0x0034/);
 assert.doesNotMatch(ps,/if\(\$DeviceId -eq 'bettermaker'\)\s*\{\s*\$targetWidth/);
});
test("V583 WesAudio performs maximize-restore before final center/resize",()=>{
 const ps=source("scripts/raw-v569-brand-editorhost.ps1");
 assert.match(ps,/if\(\$DeviceId -ne 'bettermaker'\)/);
 const max=ps.indexOf("ShowWindowAsync($hwnd,3)");
 const restore=ps.indexOf("ShowWindowAsync($hwnd,9)",max);
 const resize=ps.indexOf("SetWindowPos(",max);
 assert.ok(max>0&&restore>max&&resize>restore);
 assert.match(ps,/RAW_EDITOR_READY/);
 const main=source("raw-v566-native-pilot.cjs");
 assert.match(main,/windowsHide:false/);
 assert.match(main,/editorError:/);
});
test("V583 loader is visible in RAW before native editor is launched and always closes",()=>{
 const js=source("raw-v569-embedded-control-room.js");
 const css=source("raw-v569-embedded-control-room.css");
 assert.match(js,/rawV583OpeningOverlay/);
 assert.match(js,/openingStage\("Loading "/);
 const paint=js.indexOf("requestAnimationFrame(()=>requestAnimationFrame(resolve))");
 const launch=js.indexOf('nativeCommand("switch",id)');
 assert.ok(paint>0&&launch>paint);
 assert.match(js,/finally\{\s*closeOpeningStage\(\)/);
 assert.match(js,/editorReady===true/);
 assert.match(css,/#rawV583OpeningOverlay\[hidden\]/);
 assert.match(css,/raw-v583-spinner/);
 assert.match(css,/prefers-reduced-motion/);
});
