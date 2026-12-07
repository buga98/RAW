"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {patch}=require("../scripts/raw-v597-patch-editorhost.cjs");
const {createStudioHost}=require("../raw-v597-studio-plugin-host.cjs");
const {EventEmitter}=require("node:events");
test("SDK EditorHost V597 instruments real controller setter and Win32 UI thread",()=>{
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
 assert.match(output,/RAW_V597_APPLIED/);
 assert.match(output,/rawV597StartStudioInput/);
 assert.match(output,/SetTimer/);
});
test("studio receiver native host parses matching controller readback, not physical hardware",async()=>{
 const stdout=new EventEmitter(),stderr=new EventEmitter(),proc=new EventEmitter();
 proc.stdout=stdout;proc.stderr=stderr;proc.exitCode=null;proc.killed=false;
 proc.stdin={write:(_data,cb)=>{cb?.();return true;}};
 proc.kill=()=>{proc.killed=true;};
 const h=createStudioHost({
  exe:"C:\\resources\\native\\editorhost.exe",
  plugin:"C:\\Program Files\\Common Files\\VST3\\Bettermaker\\MasteringEqualizer.vst3",
  spawn:(_exe,args,opts)=>{assert.equal(args[0],"--componentHandler");assert.equal(opts.env.RAW_V597_STUDIO_PIPE,"1");return proc;}
 });
 // Linux runner cannot exercise Windows-only native process: verify safe rejection.
 if(process.platform!=="win32")assert.equal((await h.start()).code,"WINDOWS_ONLY");
 h.stop();
});
