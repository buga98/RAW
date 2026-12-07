"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {patch}=require("../scripts/raw-v599-patch-editorhost.cjs");
test("V599 dispatches original VST3 commands through Windows UI message instead of timer",()=>{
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
 assert.match(output,/CreateWindowExW\(0,cls\.lpszClassName/);
 assert.match(output,/HWND_MESSAGE/);
 assert.match(output,/PostMessageW\(rawV599DispatchWindow,rawV599DispatchMessage/);
 assert.match(output,/rawV597DrainOnUiThread\(\)/);
 assert.match(output,/RAW_V599_QUEUED/);
 assert.match(output,/RAW_V599_DISPATCH/);
 assert.match(output,/RAW_V598_DISPLAY/);
 assert.match(output,/RAW_V597_APPLIED/);
 assert.doesNotMatch(output,/SetTimer\(nullptr/);
});
