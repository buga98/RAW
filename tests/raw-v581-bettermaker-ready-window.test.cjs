"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {EventEmitter}=require("node:events");
const {createPilot}=require("../raw-v566-native-pilot.cjs");
const source=name=>fs.readFileSync(path.join(__dirname,"..",name),"utf8");

test("V583 all vendor editors are larger and monitor-clamped without hiding original plugin",()=>{
 const ps=source("scripts/raw-v569-brand-editorhost.ps1");
 assert.match(ps,/\$DeviceId -ne 'bettermaker'/);
 assert.match(ps,/\$width,1250/);
 assert.match(ps,/\$height,840/);
 assert.match(ps,/\$screen\.Height-24/);
 assert.match(ps,/MainWindowHandle/);
 assert.match(ps,/SetWindowPos\(/);
 assert.match(ps,/ShowWindowAsync\(\$hwnd,9\)/);
 assert.ok(ps.lastIndexOf('SetWindowPos(')>ps.lastIndexOf('ShowWindowAsync($hwnd,9)'));
 assert.match(ps,/RAW_EDITOR_READY/);
});
test("V582 original VST3 starts visible; readiness is reported only after window helper",()=>{
 const children=[];
 const spawn=(file,args,opts)=>{
   const child=new EventEmitter();
   child.pid=4100+children.length;child.exitCode=null;child.killed=false;
   child.stdout=new EventEmitter();
   child.kill=()=>{child.killed=true;return true};
   children.push({file,args,opts,child});
   return child;
 };
 const pilot=createPilot({root:"C:\\RAW",platform:"win32",
  env:{RAW_TEST_MODE:"1",RAW_V566_NATIVE_PILOT:"1",RAW_V569_BRANDED_HOST:"1"},
  exists:()=>true,spawn});
 assert.equal(pilot.launch().ok,true);
 assert.equal(children.length,2);
 assert.equal(children[0].opts.windowsHide,false);
 assert.deepEqual(children[1].opts.stdio,["ignore","pipe","pipe"]);
 assert.equal(pilot.status().editorReady,false);
 children[1].child.stdout.emit("data",Buffer.from("RAW_EDITOR_READY\n"));
 assert.equal(pilot.status().editorReady,true);
 children[0].child.emit("exit",0);
 assert.equal(pilot.status().editorReady,false);
 assert.equal(pilot.status().deviceId,null);
});
test("V581 RAW UI uses a loading indicator until verified editor readiness",()=>{
 const js=source("raw-v569-embedded-control-room.js");
 const css=source("raw-v569-embedded-control-room.css");
 assert.match(js,/raw-v581-loading/);
 assert.match(js,/editorReady===true/);
 assert.match(js,/attempt<60/);
 assert.match(css,/@keyframes raw-v581-spin/);
 assert.match(css,/prefers-reduced-motion/);
});

test("V582 captures window helper failure without concealing original vendor editor",()=>{
 const children=[];
 const spawn=(file,args,opts)=>{
   const child=new EventEmitter();
   child.pid=5100+children.length;child.exitCode=null;child.killed=false;
   child.stdout=new EventEmitter();child.stderr=new EventEmitter();
   child.kill=()=>{child.killed=true;return true};
   children.push({file,args,opts,child});
   return child;
 };
 const pilot=createPilot({root:"C:\\RAW",platform:"win32",
  env:{RAW_TEST_MODE:"1",RAW_V566_NATIVE_PILOT:"1",RAW_V569_BRANDED_HOST:"1"},
  exists:()=>true,spawn});
 assert.equal(pilot.launch().ok,true);
 assert.equal(children[0].opts.windowsHide,false);
 children[1].child.stderr.emit("data",Buffer.from("Test helper failure"));
 children[1].child.emit("exit",2);
 assert.match(pilot.status().editorError,/WINDOW_HELPER_EXIT_2/);
 assert.equal(pilot.status().deviceId,"bettermaker");
 assert.equal(pilot.status().editorReady,false);
});
