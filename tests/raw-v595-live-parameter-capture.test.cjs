"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {EventEmitter}=require("node:events");
const {patch}=require("../scripts/raw-v595-patch-editorhost.cjs");
const {createHost}=require("../raw-v594-original-host.cjs");
test("official EditorHost native patch captures VST3 performEdit with original ParamID",()=>{
 const source=[
  "#include <cstdio>",
  "class ComponentHandler : public IComponentHandler",
  "{",
  "tresult beginEdit (ParamID id) { return kNotImplemented; }",
  'tresult performEdit (ParamID id, ParamValue valueNormalized) {',
  'SMTG_DBPRT2 ("performEdit called (%d, %f)\\n", id, valueNormalized);',
  "return kNotImplemented; }",
  "};",
  "static ComponentHandler gComponentHandler;",
  "auto editController = plugProvider->getController ();",
  "editController->release (); // plugProvider does an addRef"
 ].join("\n");
 const out=patch(source);
 assert.match(out,/RAW_V595_EDIT/);
 assert.match(out,/normalizedParamToPlain/);
 assert.match(out,/gRawV595Controller = editController/);
 assert.match(out,/return kResultOk/);
 assert.match(out,/#include <cmath>/);
});
test("native host accepts only numeric VST3 stdout edits, preserves plugin id",()=>{
 const stdout=new EventEmitter(),proc=new EventEmitter();
 proc.stdout=stdout;proc.exitCode=null;proc.killed=false;proc.kill=()=>{proc.killed=true;};
 const edits=[],args=[];
 const vendor="C:\\Program Files\\Common Files\\VST3\\Bettermaker\\MasteringEqualizer.vst3";
 const h=createHost({resources:"C:\\Resources",platform:"win32",
  exists:()=>true,find:()=>vendor,onEdit:e=>edits.push(e),
  spawn:(bin,a,opts)=>{args.push(a);assert.deepEqual(opts.stdio,["ignore","pipe","ignore"]);return proc;}});
 assert.equal(h.open().ok,true);
 assert.equal(args[0][0],"--componentHandler");
 stdout.emit("data",Buffer.from("RAW_V595_EDIT 812 0.61 2.5\nbad\nRAW_V595_EDIT 70 2.0 0\nRAW_V595_EDIT 901 0.4"));
 stdout.emit("data",Buffer.from(" 128\n"));
 assert.deepEqual(edits,[{id:812,normalized:0.61,plain:2.5},{id:901,normalized:0.4,plain:128}]);
 assert.equal(h.close().ok,true);
});
test("native host without capture still launches independent original vendor editor",()=>{
 const child=new EventEmitter();child.exitCode=null;child.killed=false;child.kill=()=>{};
 const vendor="C:\\Program Files\\Common Files\\VST3\\Bettermaker\\MasteringEqualizer.vst3";
 const h=createHost({resources:"C:\\Resources",platform:"win32",exists:()=>true,
  find:()=>vendor,spawn:(_bin,args,opts)=>{
   assert.deepEqual(args,[vendor]);assert.equal(opts.stdio,"ignore");return child;
  }});
 assert.equal(h.open().ok,true);
});
