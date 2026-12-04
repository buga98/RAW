"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..");
const read=name=>fs.readFileSync(path.join(root,name),"utf8");
test("V576 studio main process exposes safely scoped local native editor selection",()=>{
 const main=read("index.js"),native=read("raw-v566-native-pilot.cjs");
 assert.match(main,/localStudioNativeEnabled:/);
 assert.match(main,/electron:\{app,BrowserWindow,ipcMain,/);
 assert.match(native,/raw-v576-studio-device/);
 assert.match(native,/UNTRUSTED_RENDERER/);
 assert.match(native,/source!==rawIndex/);
 assert.match(native,/\["bettermaker","ngBusComp","ngTubeComp"\]\.includes\(deviceId\)/);
 assert.match(native,/if\(command==="launch"\)/);
 assert.match(native,/if\(command==="stop"\)/);
});
test("V576 Windows studio has original VST3 selection UI INSIDE RAW, never fakes vendor graphics",()=>{
 const js=read("raw-v569-embedded-control-room.js");
 const css=read("raw-v569-embedded-control-room.css");
 const preload=read("preload.js");
 for(const id of ["rawV576Selector","rawV576NativeMessage","rawV576Stop","bettermaker","ngBusComp","ngTubeComp"])
   assert.ok(js.includes(id),id);
 assert.match(js,/nativeCommand\("switch",id\)/);
 assert.match(js,/original VST3/i);
 assert.match(js,/info\.localStudioNativeEnabled/);
 assert.match(css,/\.raw-v576-selector/);
 assert.match(preload,/nativeStudioV576:/);
 assert.match(js,/kind:"frame"/);
});
test("V576 native pilot reports selected process and guards parallel launches",()=>{
 const {createPilot}=require("../raw-v566-native-pilot.cjs");
 const listeners={};
 const child={pid:123,exitCode:null,killed:false,once:(name,fn)=>{listeners[name]=fn;},kill(){this.killed=true;return true;}};
 const p=createPilot({root:"C:\\raw",env:{RAW_TEST_MODE:"1",RAW_V566_NATIVE_PILOT:"1"},platform:"win32",
  exists:()=>true,findVendor:id=>id+".vst3",spawn:()=>child});
 assert.equal(p.status().deviceId,null);
 assert.equal(p.launchDevice("ngTubeComp").ok,true);
 assert.equal(p.status().deviceId,"ngTubeComp");
 assert.equal(p.launchDevice("bettermaker").code,"HOST_ALREADY_RUNNING");
 assert.equal(p.stop().ok,true);
 assert.equal(p.status().deviceId,null);
});
