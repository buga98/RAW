"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const os=require("node:os");
const path=require("node:path");
const {scan,classify}=require("../raw-v573-native-inventory.cjs");

test("V573 scanner recognizes only original allowlisted Bettermaker and WesAudio VST3 names",()=>{
 assert.equal(classify("MasteringEqualizer.vst3"),"bettermaker");
 assert.equal(classify("WesAudio_ngBusComp.vst3"),"ngBusComp");
 assert.equal(classify("ngTubeComp.vst3"),"ngTubeComp");
 assert.equal(classify("ngbus_compressor_x64.vst3"),"ngBusComp");
 assert.equal(classify("ngtube_comp_x64.vst3"),"ngTubeComp");
 assert.equal(classify("Spyware.vst3"),null);
});
test("V573 inventory checks installed files and does not invent physical connectivity",()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),"raw-v573-inventory-"));
 try{
   fs.mkdirSync(path.join(root,"Bettermaker"),{recursive:true});
   fs.mkdirSync(path.join(root,"WesAudio"),{recursive:true});
   fs.mkdirSync(path.join(root,"Bettermaker","MasteringEqualizer.vst3"));
   fs.mkdirSync(path.join(root,"WesAudio","ngbus_compressor_x64.vst3"));
   fs.mkdirSync(path.join(root,"WesAudio","ngtube_comp_x64.vst3"));
   const result=scan({root});
   assert.deepEqual(result.devices.map(d=>d.originalVst3Installed),[true,true,true]);
   assert.equal(result.devices[0].hardwareConnected,"not-determined-by-file-scan");
   assert.equal(result.devices[1].analogAudioRouting,"not-determined-by-file-scan");
   assert.equal(result.scannedEntries>0,true);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
test("V573 inventory tolerates missing directories and never exposes local binary paths",()=>{
 const result=scan({root:"Z:\\RAW_nonexistent_studio_vst3_test"});
 assert.deepEqual(result.devices.map(d=>d.originalVst3Installed),[false,false,false]);
 assert.equal(JSON.stringify(result).includes("Z:\\"),false);
});
test("V573 studio client only requests private, authenticated read-only inventory",()=>{
 const {commandPayload}=require("../raw-v567-remote-client.cjs");
 assert.deepEqual(commandPayload({kind:"inventory"}),{method:"GET",path:"/inventory"});
 assert.equal(commandPayload({kind:"select",deviceId:"ngBusComp"}),null);
});
