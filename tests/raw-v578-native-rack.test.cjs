"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {EventEmitter}=require("node:events");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");

test("V578 original plugin is displayed inside RAW with automatic connection and dynamic native title",()=>{
 const panel=read("raw-v569-embedded-control-room.js");
 const flow=read("raw-v573-studio-flow.js");
 const native=read("raw-v566-native-pilot.cjs");
 assert.match(panel,/rawV578ActiveTitle/);
 assert.match(panel,/raw-studio-select-native-device/);
 assert.match(panel,/nativeCommand\("switch",id\)/);
 assert.match(panel,/raw-v579-floating-mode/);
 assert.match(panel,/Floating VST3/);
 assert.match(panel,/setDeviceTitle\(id\)/);
 assert.match(panel,/Original VST3 editors open in separate floating Windows windows/);
 assert.match(flow,/OPEN VST3 WINDOW/);
 assert.match(flow,/dispatchEvent\(new CustomEvent\("raw-studio-select-native-device"/);
 assert.match(native,/if\(command==="switch"\)return pilot\.switchDevice\(deviceId\)/);
});
test("V578 local vendor switch stops prior EditorHost before launching the selected original VST3",async()=>{
 const {createPilot}=require("../raw-v566-native-pilot.cjs");
 const opened=[];let previous=null;
 const pilot=createPilot({root:"C:\\RAW",platform:"win32",env:{RAW_TEST_MODE:"1",RAW_V566_NATIVE_PILOT:"1"},
   exists:()=>true,findVendor:id=>id+".vst3",
   spawn:(exe,args)=>{
     if(exe==="powershell.exe")return new EventEmitter();
     const p=new EventEmitter();
     p.pid=opened.length+1;p.exitCode=null;p.killed=false;
     p.kill=()=>{p.killed=true;p.exitCode=0;opened.push("stop");p.emit("exit",0);return true;};
     previous=p;opened.push(args[0]);return p;
   }
 });
 assert.equal(pilot.launchDevice("bettermaker").ok,true);
 const ngBus=await pilot.switchDevice("ngBusComp");
 assert.equal(ngBus.ok,true);
 assert.equal(ngBus.deviceId,"ngBusComp");
 assert.equal(pilot.status().deviceId,"ngBusComp");
 assert.equal(opened[0].includes("MasteringEqualizer.vst3"),true);
 assert.equal(opened[1],"stop");
 assert.equal(opened[2],"ngBusComp.vst3");
 assert.equal((await pilot.switchDevice("ngBusComp")).code,"HOST_ALREADY_SELECTED");
 const ngTube=await pilot.switchDevice("ngTubeComp");
 assert.equal(ngTube.ok,true);
 assert.equal(pilot.status().deviceId,"ngTubeComp");
 assert.equal(opened[3],"stop");
 assert.equal(opened[4],"ngTubeComp.vst3");
 assert.equal((await pilot.switchDevice("unknown")).code,"DEVICE_NOT_ALLOWED");
 pilot.stop();
});
test("V578 stop timeout prevents launching another native plugin while previous host still exists",async()=>{
 const {createPilot}=require("../raw-v566-native-pilot.cjs");
 let starts=0;
 const pilot=createPilot({root:"C:\\RAW",platform:"win32",env:{RAW_TEST_MODE:"1",RAW_V566_NATIVE_PILOT:"1"},
   exists:()=>true,findVendor:id=>id+".vst3",
   spawn:()=>{starts++;const p=new EventEmitter();p.pid=starts;p.exitCode=null;p.killed=false;p.kill=()=>{p.killed=true;return true;};return p;}
 });
 assert.equal(pilot.launchDevice("bettermaker").ok,true);
 const response=await pilot.switchDevice("ngTubeComp");
 assert.equal(response.code,"HOST_EXIT_TIMEOUT");
 assert.equal(starts,1);
});
