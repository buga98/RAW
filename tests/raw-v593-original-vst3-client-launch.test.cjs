"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {launch}=require("../raw-v593-original-vst3-client-launch.cjs");
const yes={ok:true,vendorVst3Installed:true,originalVst3HostBuilt:true};
test("does not launch original editor without legal local installation and compiled SDK EditorHost",()=>{
 let count=0;const stub=()=>{count++;throw Error("SPAWN_CALLED");};
 assert.equal(launch({platform:"win32",check:()=>({...yes,vendorVst3Installed:false}),pilotFactory:stub,env:{RAW_V593_ORIGINAL_EDITOR_OPT_IN:"1"}}).code,"ORIGINAL_BETTERMAKER_PLUGIN_NOT_INSTALLED");
 assert.equal(launch({platform:"win32",check:()=>({...yes,originalVst3HostBuilt:false}),pilotFactory:stub,env:{RAW_V593_ORIGINAL_EDITOR_OPT_IN:"1"}}).code,"ORIGINAL_VST3_SDK_EDITORHOST_NOT_BUILT");
 assert.equal(launch({platform:"win32",check:()=>yes,pilotFactory:stub,env:{}}).code,"ORIGINAL_VENDOR_EDITOR_EXPLICIT_OPT_IN_REQUIRED");
 assert.equal(count,0);
});
test("approved launcher delegates to proven original V566 host without claiming hardware",()=>{
 let args,launched=0;
 const r=launch({platform:"win32",check:()=>yes,env:{RAW_V593_ORIGINAL_EDITOR_OPT_IN:"1"},
  pilotFactory:opts=>{args=opts;return {launch:()=>{launched++;return {ok:true,code:"HOST_PROCESS_STARTED_NOT_HARDWARE_VERIFIED"};},status:()=>({editorReady:true})};}});
 assert.equal(r.ok,true);assert.equal(r.code,"ORIGINAL_VENDOR_EDITOR_STARTED");assert.equal(launched,1);
 assert.equal(args.env.RAW_V566_NATIVE_PILOT,"1");assert.equal(args.env.RAW_DESKTOP_BETA,"0");
 assert.equal(r.hostHardwareControl,"UNVERIFIED");
 assert.equal(r.localPluginWithoutHardware,"UNVERIFIED");
});
