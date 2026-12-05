"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {inspect}=require("../raw-v593-original-vst3-readiness.cjs");
const {acceptManifest,mapCommand}=require("../raw-v593-vendor-param-map.cjs");
const path=require("node:path");
test("readiness is read only and refuses to assert host/hardware based on vendor plugin alone",()=>{
 const a=inspect({root:"C:\\raw",platform:"win32",exists:p=>p.endsWith("MasteringEqualizer.vst3"),
  find:()=> "C:\\Program Files\\Common Files\\VST3\\Bettermaker\\MasteringEqualizer.vst3",
  stat:()=>({isFile:()=>true})});
 assert.equal(a.vendorVst3Installed,true);
 assert.equal(a.originalVst3HostBuilt,false);
 assert.equal(a.canAttemptOriginalEditor,false);
 assert.equal(a.physicalHardwareReadback,"NOT_YET_VERIFIED");
 assert.equal(a.vendorBinaryIncludedInRAW,false);
 assert.equal(inspect({platform:"darwin"}).code,"WINDOWS_ONLY");
});
test("local native editor requires vendor install AND actual SDK editorhost executable",()=>{
 const a=inspect({root:"C:\\raw",platform:"win32",exists:()=>true,
  find:()=> "C:\\Program Files\\Common Files\\VST3\\Bettermaker\\MasteringEqualizer.vst3",
  stat:()=>({isFile:()=>true})});
 assert.equal(a.canAttemptOriginalEditor,true);
 assert.equal(a.hostParameterIds,"NOT_YET_ENUMERATED");
});
test("raw parameter cannot be used as guessed vendor automation identifier",()=>{
 assert.equal(acceptManifest({deviceId:"bettermaker_eq",parameters:[
  {rawParameter:"eq1Gain",hostParamId:7,hostTitle:"Gain 1",source:"GUESS",probePairs:[{plain:0,normalized:0},{plain:1,normalized:.1}]}
 ]},[{id:7,title:"Gain 1",normalized:0}]),null);
});
test("only verified host IDs and exact observed conversion pairs may translate commands",()=>{
 const host=[{id:812,title:"Vendor Parameter A",normalized:0.5}];
 const manifest=acceptManifest({deviceId:"bettermaker_eq",parameters:[
  {rawParameter:"eq1Gain",hostParamId:812,hostTitle:"Vendor Parameter A",
   source:"VENDOR_VST3_HOST_ENUMERATION",
   probePairs:[{plain:2.5,normalized:0.61},{plain:0,normalized:0.5}]}
 ]},host);
 assert.equal(manifest.get("eq1Gain").hostParamId,812);
 assert.deepEqual(mapCommand({deviceId:"bettermaker_eq",parameter:"eq1Gain",value:2.5,seq:4},manifest),
  {hostParamId:812,normalized:0.61,seq:4,deviceId:"bettermaker_eq",rawParameter:"eq1Gain",plainValue:2.5});
 assert.equal(mapCommand({deviceId:"bettermaker_eq",parameter:"eq1Gain",value:2.6,seq:5},manifest),null);
 assert.equal(mapCommand({deviceId:"bettermaker_eq",parameter:"eq2Gain",value:2.5,seq:6},manifest),null);
});
