"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const path=require("node:path"),EventEmitter=require("node:events");
const {createHost}=require("../raw-v594-original-host.cjs");
const vendor="C:\\Program Files\\Common Files\\VST3\\Bettermaker\\MasteringEqualizer.vst3";
test("V594 host is bundled independently of proprietary original vendor VST3",()=>{
 const host=createHost({resources:"C:\\TestResources",platform:"win32",
  exists:p=>p.endsWith("editorhost.exe"),find:()=>null});
 assert.equal(host.status().hostIncluded,true);
 assert.equal(host.status().vendorPluginInstalled,false);
 assert.equal(host.open().code,"INSTALL_OFFICIAL_BETTERMAKER_VST3");
});
test("V594 launches only trusted installed vendor VST3 with no shell or screen streaming",()=>{
 const calls=[],proc=new EventEmitter();
 proc.exitCode=null;proc.killed=false;proc.kill=()=>{proc.killed=true;};
 const h=createHost({resources:"C:\\Resources",platform:"win32",exists:()=>true,
  find:()=>vendor,spawn:(file,args,opts)=>{calls.push({file,args,opts});return proc;}});
 assert.equal(h.open().ok,true);
 assert.equal(h.status().running,true);
 assert.equal(calls.length,1);
 assert.equal(calls[0].args[0],vendor);
 assert.equal(calls[0].opts.shell,false);
 assert.equal(h.status().hardwareVerified,false);
 assert.equal(h.close().ok,true);
});
test("V594 rejects vendor path outside trusted installed VST3 tree",()=>{
 let calls=0;
 const host=createHost({resources:"C:\\Resources",platform:"win32",exists:()=>true,
  find:()=> "C:\\Users\\Luka\\Downloads\\fake.vst3",spawn:()=>{calls++;}});
 assert.equal(host.open().code,"INSTALL_OFFICIAL_BETTERMAKER_VST3");
 assert.equal(calls,0);
});
