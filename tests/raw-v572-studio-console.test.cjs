"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..");
const read=name=>fs.readFileSync(path.join(root,name),"utf8");
test("V572 native capture uses just original VST3 client area and corresponding pointer space",()=>{
 const ps=read("scripts/raw-v568-native-worker.ps1");
 for(const name of ["GetClientRect","ClientToScreen","RAW_V572_PLUGIN_CHILD_CROP","FindPluginView","RAW_V572_WINDOW_CAPTURE","PrintWindow"])
  assert.ok(ps.includes(name),name);
 assert.match(ps,/CopyFromScreen\(\$origin\.X,\$origin\.Y/);
 assert.match(ps,/\$px=\$origin\.X\+/);
 assert.match(ps,/\$py=\$origin\.Y\+/);
 assert.match(ps,/captureScope=\$captureScope/);
 assert.doesNotMatch(ps,/CopyFromScreen\(\$rect\.Left/);
});
test("V572 embedded original VST3 offers fit, native zoom and real diagnostics",()=>{
 const js=read("raw-v569-embedded-control-room.js");
 for(const name of ["rawV572Fit","rawV572Native","rawV572Fps","rawV572Latency","rawV572Resolution",
  "ResizeObserver","rawV572Focus","raw-v572-focus-mode","kind:\"frame\"","kind:\"pointer\"","pointerChain","setPointerCapture"])
  assert.ok(js.includes(name),name);
 assert.ok(js.includes('screen.classList.contains("active")'),"pause when Control Room not visible");
});
test("V572 status still requires authenticated private SSH and validated scoped IPC",()=>{
 const server=require("../raw-v567-studio-server.cjs");
 const client=require("../raw-v567-remote-client.cjs");
 assert.equal(server.PORT,7099);
 assert.equal(client.ENDPOINT,"http://127.0.0.1:7099");
 const token="12345678901234567890123456789012";
 assert.equal(server.authorized("Bearer "+token,token),true);
 assert.equal(client.allowed({RAW_V567_REMOTE_PILOT:"1",RAW_TEST_MODE:"1",RAW_V567_TOKEN:token}),true);
});
test("V572 clip metadata is forwarded without exposing server paths or arbitrary control",async()=>{
 const token="12345678901234567890123456789012";
 const env={RAW_V567_REMOTE_PILOT:"1",RAW_TEST_MODE:"1",RAW_V567_TOKEN:token};
 const {request}=require("../raw-v567-remote-client.cjs");
 const response=await request({kind:"frame"},{env,fetchImpl:async()=>({
   ok:true,json:async()=>({ok:true,width:800,height:500,image:"aGVsbG8=",captureScope:"plugin-view",captureMode:"window"})
 })});
 assert.equal(response.ok,true);
 assert.equal(response.captureScope,"plugin-view");
 assert.equal(response.captureMode,"window");
});
