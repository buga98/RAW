"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {EventEmitter}=require("node:events");
const {patch}=require("../scripts/raw-v598-patch-editorhost.cjs");
const {createStudioHost}=require("../raw-v597-studio-plugin-host.cjs");
const {runOnce}=require("../raw-v597-windows-studio-receiver.cjs");
test("V598 instruments original native controller display and vendor view redraw",()=>{
 const source=[
 "#include <cstdio>","#include <iostream>",
 "class ComponentHandler : public IComponentHandler","{",
 "tresult beginEdit (ParamID id) { return kNotImplemented; }",
 "tresult performEdit (ParamID id, ParamValue valueNormalized) {",
 'SMTG_DBPRT2 ("performEdit called (%d, %f)\\n", id, valueNormalized);',
 "return kNotImplemented; }","};",
 "static ComponentHandler gComponentHandler;",
 "auto editController = plugProvider->getController ();",
 "editController->release (); // plugProvider does an addRef",
 "createViewAndShow (editController);"
 ].join("\n");
 const output=patch(source);
 assert.match(output,/setParamNormalized\(cmd\.id,cmd\.normalized\)/);
 assert.match(output,/getParamStringByValue\(cmd\.id,got,rawV598Display\)/);
 assert.match(output,/RAW_V598_DISPLAY/);
 assert.match(output,/RedrawWindow/);
 assert.match(output,/RAW_V597_APPLIED/);
});
test("V598 Studio receiver does not lie about failed controller readback",async()=>{
 const cmd={id:634049235,normalized:0.72,seq:22,source:"original-bettermaker-vst3"};
 let reply=null;
 async function fetcher(url,opts){
  if(url.endsWith("/studio/next"))return {status:200,data:{job:{id:"test-job",command:cmd}}};
  if(url.endsWith("/studio/reply")){
   reply=JSON.parse(opts.body);return {status:200,data:{ok:true}};
  }
  throw Error("BAD_PATH");
 }
 const lines=[];
 await runOnce({relayUrl:"https://example.test",studioToken:"s".repeat(48)},fetcher,{
  onReceive:(...parts)=>lines.push(parts.join(" ")),
  apply:async()=>({ok:false,code:"VST3_CONTROLLER_READBACK_MISMATCH",readbackNormalized:0.31,
   vendorDisplay:"132_Hz",matchesRequested:false})
 });
 assert.equal(reply.status,503);
 assert.equal(reply.body.received,true);
 assert.equal(reply.body.pluginApplied,false);
 assert.equal(reply.body.verified,false);
 assert.equal(reply.body.pluginReadbackNormalized,0.31);
 assert.equal(reply.body.pluginVendorDisplay,"132_Hz");
 assert.match(lines.join("\n"),/RAW_V598_STUDIO_APPLY/);
});
test("V598 on Windows matches controller stdout seq + vendor UI display",async t=>{
 if(process.platform!=="win32")return t.skip("Native simulated protocol test on Windows CI");
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"raw-v598-"));
 const exe=path.join(dir,"editorhost.exe"),plugin=path.join(dir,"fake.vst3");
 fs.writeFileSync(exe,"x");fs.writeFileSync(plugin,"x");
 const stdout=new EventEmitter(),stderr=new EventEmitter(),proc=new EventEmitter();
 proc.stdout=stdout;proc.stderr=stderr;proc.stdin={
  write(data,done){
   const parts=data.trim().split(" ");
   const seq=Number(parts[1]),id=Number(parts[2]),normalized=Number(parts[3]);
   setImmediate(()=>{
    stdout.emit("data",Buffer.from("RAW_V598_DISPLAY "+seq+" "+id+" 430_Hz\n"));
    stdout.emit("data",Buffer.from("RAW_V597_APPLIED "+seq+" "+id+" "+normalized+" 1\n"));
   });done?.();return true;
  }
 };
 proc.kill=()=>{proc.killed=true;};
 const h=createStudioHost({exe,plugin,spawn:()=>{setImmediate(()=>stdout.emit("data",Buffer.from("RAW_V597_STUDIO_READY\n")));return proc;}});
 try{
  const result=await h.apply({id:634049235,normalized:0.709803938865662,seq:8});
  assert.equal(result.ok,true);
  assert.equal(result.vendorDisplay,"430_Hz");
  assert.equal(result.matchesRequested,true);
  assert.equal(result.verifiedHardware,false);
 }finally{h.stop();fs.rmSync(dir,{recursive:true,force:true});}
});
