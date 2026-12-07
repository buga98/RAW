"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {EventEmitter}=require("node:events");
const {patch}=require("../scripts/raw-v596-patch-editorhost.cjs");
const {createHost}=require("../raw-v594-original-host.cjs");
test("V596 adds whole-controller enumeration to native VST3 parameter capture",()=>{
 const source=[
 "#include <cstdio>",
 "class ComponentHandler : public IComponentHandler",
 "{",
 "tresult beginEdit (ParamID id) { return kNotImplemented; }",
 "tresult performEdit (ParamID id, ParamValue valueNormalized) {",
 'SMTG_DBPRT2 ("performEdit called (%d, %f)\\n", id, valueNormalized);',
 "return kNotImplemented; }",
 "};",
 "static ComponentHandler gComponentHandler;",
 "auto editController = plugProvider->getController ();",
 "editController->release (); // plugProvider does an addRef"
 ].join("\n");
 const out=patch(source);
 assert.match(out,/RAW_V596_PARAM/);
 assert.match(out,/getParameterInfo/);
 assert.match(out,/RAW_V595_EDIT/);
 assert.match(out,/rawInfo\.stepCount/);
});
test("native host parses all parameter metadata while keeping true VST3 edits",()=>{
 const stdout=new EventEmitter(),proc=new EventEmitter();
 proc.stdout=stdout;proc.exitCode=null;proc.killed=false;proc.kill=()=>{proc.killed=true;};
 const metadata=[],edits=[];
 const vendor="C:\\Program Files\\Common Files\\VST3\\Bettermaker\\MasteringEqualizer.vst3";
 const h=createHost({resources:"C:\\Resources",platform:"win32",
  exists:()=>true,find:()=>vendor,onEdit:e=>edits.push(e),onParameter:p=>metadata.push(p),
  spawn:(_bin,args,opts)=>{assert.equal(args[0],"--componentHandler");assert.deepEqual(opts.stdio,["ignore","pipe","ignore"]);return proc;}});
 assert.equal(h.open().ok,true);
 stdout.emit("data",Buffer.from("RAW_V596_PARAM 634049235 255 1 0.000000 EQ1_Frequency\nRAW_V595_EDIT 634049235 0.607843 0.607843\n"));
 assert.equal(metadata.length,1);
 assert.deepEqual(metadata[0],{id:634049235,stepCount:255,flags:1,defaultNormalized:0,title:"EQ1 Frequency"});
 assert.deepEqual(edits,[{id:634049235,normalized:0.607843,plain:0.607843}]);
});
