"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const path=require("node:path");
const {createHost,pluginPath}=require("../raw-v607-mac-original-host.cjs");
test("Mac V607 always requires official local vendor plugin and bundled native editorhost",()=>{
 const host=createHost({platform:"darwin",resources:"/Applications/RAW.app/Contents/Resources",
  exists:()=>false,find:()=>null});
 assert.equal(host.status().ready,false);
 assert.equal(host.open().code,"EDITORHOST_NOT_BUNDLED");
});
test("Mac V607 reports missing official plugin without starting process",()=>{
 const host=createHost({platform:"darwin",resources:"/Applications/RAW.app/Contents/Resources",
  exists:()=>true,find:()=>null,spawn:()=>{throw Error("SHOULD_NOT_SPAWN")}});
 assert.equal(host.open().code,"INSTALL_OFFICIAL_BETTERMAKER_MAC_VST3");
});
test("Mac V607 rejects non-macOS native editor",()=>{
 const host=createHost({platform:"win32",resources:"/tmp",exists:()=>true});
 assert.equal(host.open().code,"MACOS_ONLY");
});
test("Mac V607 never accepts a made-up plugin path",()=>{
 const result=pluginPath({exists:()=>false,readdir:()=>{throw Error("missing")}});
 assert.equal(result,null);
});
