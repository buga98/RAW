"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..");
const read=name=>fs.readFileSync(path.join(root,name),"utf8");
test("V569 RAW Control Room mounts native vendor editor without a replaced plugin drawing",()=>{
 const html=read("index.html");
 assert.match(html,/id="pluginHost"/);
 assert.match(html,/raw-v569-embedded-control-room\.js/);
 assert.match(html,/raw-v569-embedded-control-room\.css/);
 const js=read("raw-v569-embedded-control-room.js");
 assert.match(js,/id="rawV569NativePanel"/);
 assert.match(js,/insertBefore\(section,host\)/);
 assert.match(js,/RAWNative\.remoteV567/);
 assert.match(js,/kind:"pointer"/);
 assert.match(js,/kind:"frame"/);
});
test("V569 native host window gets custom branding and non-resizable style only when opted in",()=>{
 const pilot=read("raw-v566-native-pilot.cjs");
 assert.match(pilot,/RAW_V569_BRANDED_HOST==="1"/);
 assert.match(pilot,/raw-v569-brand-editorhost\.ps1/);
 const ps=read("scripts/raw-v569-brand-editorhost.ps1");
 assert.match(ps,/RAW - Remote Audio Workstation/);
 assert.match(ps,/SetWindowText/);
 assert.match(ps,/SetWindowPos/);
 assert.match(ps,/0x00040000/);
});
test("V569 transport never opens an arbitrary remote URL and keeps explicit pilot gating",()=>{
 const client=require("../raw-v567-remote-client.cjs");
 const token="12345678901234567890123456789012";
 assert.equal(client.allowed({RAW_TEST_MODE:"1",RAW_V567_REMOTE_PILOT:"1",RAW_V567_TOKEN:token}),true);
 assert.equal(client.allowed({RAW_TEST_MODE:"1",RAW_V567_REMOTE_PILOT:"1",RAW_V567_TOKEN:"no"}),false);
 assert.equal(client.ENDPOINT,"http://127.0.0.1:7099");
 const source=read("raw-v567-remote-client.cjs");
 assert.match(source,/rawIndexUrl/);
 assert.match(source,/UNTRUSTED_VIEWER/);
});
