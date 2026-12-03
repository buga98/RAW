"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {EventEmitter}=require("node:events");
const path=require("node:path");
const {isEnabled,createPilot,pilotPaths}=require("../raw-v566-native-pilot.cjs");
const optin={RAW_TEST_MODE:"1",RAW_V566_NATIVE_PILOT:"1"};
test("native pilot requires Windows local test and explicit opt-in; disabled in packaged beta",()=>{
  assert.equal(isEnabled(optin,"win32"),true);
  assert.equal(isEnabled(optin,"darwin"),false);
  assert.equal(isEnabled({RAW_TEST_MODE:"1"},"win32"),false);
  assert.equal(isEnabled({RAW_V566_NATIVE_PILOT:"1"},"win32"),false);
  assert.equal(isEnabled({...optin,RAW_DESKTOP_BETA:"1"},"win32"),false);
});
test("pilot paths only resolve local known host and original vendor VST3",()=>{
  const {host,plugin}=pilotPaths("C:\\raw");
  assert.equal(host,path.join("C:\\raw",".raw-tools","vst3sdk-build","bin","Release","editorhost.exe"));
  assert.match(plugin,/MasteringEqualizer\.vst3$/);
});
test("pilot never launches unless compiled host and vendor VST3 exist",()=>{
  let called=0;
  const pilot=createPilot({root:"C:\\raw",env:optin,platform:"win32",exists:()=>false,spawn:()=>{called++;}});
  assert.equal(pilot.launch().code,"EDITORHOST_NOT_BUILT");
  assert.equal(called,0);
});
test("pilot spawns exactly one vendor executable, no shell, and blocks simultaneous launches",()=>{
  const launched=[];
  const child=new EventEmitter();
  child.pid=1234;child.exitCode=null;child.killed=false;child.kill=()=>{child.killed=true;return true;};
  const pilot=createPilot({root:"C:\\raw",env:optin,platform:"win32",
    exists:()=>true,spawn:(file,args,opts)=>{launched.push({file,args,opts});return child;}});
  assert.equal(pilot.launch().ok,true);
  assert.equal(pilot.launch().code,"HOST_ALREADY_RUNNING");
  assert.equal(launched.length,1);
  assert.equal(launched[0].file,pilot.paths.host);
  assert.deepEqual(launched[0].args,[pilot.paths.plugin]);
  assert.equal(launched[0].opts.shell,false);
  assert.equal(pilot.stop().code,"STOP_REQUESTED");
  assert.equal(child.killed,true);
});
