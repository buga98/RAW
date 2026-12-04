"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const os=require("node:os");
const {createPilot}=require("../raw-v566-native-pilot.cjs");
const {findOriginalVst3}=require("../raw-v573-native-inventory.cjs");
const env={RAW_TEST_MODE:"1",RAW_V566_NATIVE_PILOT:"1"};
test("V574 host allowlists only all three original VST3 previews, no arbitrary plugin paths",()=>{
 const spawned=[];
 const children=[];
 const pilot=createPilot({root:"C:\\RAW_TEST",env,platform:"win32",
  exists:()=>true,
  findVendor:id=>"C:\\Program Files\\Common Files\\VST3\\WesAudio\\"+id+".vst3",
  spawn:(bin,args,options)=>{
   spawned.push({bin,args,options});
   const child={pid:children.length+1,exitCode:null,killed:false,once(){},
     kill(){this.killed=true;return true;}};
   children.push(child);return child;
  }
 });
 assert.equal(pilot.launchDevice("http://evil.example/virus.exe").code,"DEVICE_NOT_ALLOWED");
 assert.equal(pilot.launchDevice("ngBusComp").ok,true);
 assert.match(spawned[0].args[0],/ngBusComp\.vst3/);
 assert.equal(spawned[0].options.shell,false);
 assert.equal(pilot.launchDevice("ngTubeComp").code,"HOST_ALREADY_RUNNING");
 pilot.stop();
 assert.equal(pilot.launchDevice("ngTubeComp").ok,true);
 assert.match(spawned[1].args[0],/ngTubeComp\.vst3/);
 pilot.stop();
});
test("V574 preview will not invent absent original plugin or physical hardware",()=>{
 const p=createPilot({root:"C:\\RAW",env,platform:"win32",exists:()=>true,findVendor:()=>null});
 assert.equal(p.launchDevice("ngTubeComp").code,"ORIGINAL_VST3_NOT_INSTALLED");
 assert.equal(p.launchDevice("ngBusComp").code,"ORIGINAL_VST3_NOT_INSTALLED");
});
test("V574 local VST3 resolver finds only installed allowlisted files",()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),"raw-v574-"));
 try{
  fs.mkdirSync(path.join(root,"WesAudio","ngbus_compressor_x64.vst3"),{recursive:true});
  fs.mkdirSync(path.join(root,"WesAudio","ngtube_comp_x64.vst3"),{recursive:true});
  fs.writeFileSync(path.join(root,"evil.vst3"),"");
  assert.match(findOriginalVst3("ngBusComp",{root}),/ngbus_compressor_x64\.vst3/);
  assert.match(findOriginalVst3("ngTubeComp",{root}),/ngtube_comp_x64\.vst3/);
  assert.equal(findOriginalVst3("evil",{root}),null);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
