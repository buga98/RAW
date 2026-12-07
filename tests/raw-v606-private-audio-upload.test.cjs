"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {enabled,register}=require("../raw-v606-private-audio-upload.cjs");
const base={RAW_V606_PRIVATE_AUDIO_PILOT:"1",RAW_V589_RELAY_URL:"https://studio.example.com",
 RAW_V589_CLIENT_TOKEN:"A".repeat(64),RAW_V589_SESSION_ID:"raw-studio-pilot-2026"};
test("V606 pilot is off by default and rejects unsafe endpoint",()=>{
 assert.equal(enabled({}),false);
 assert.equal(enabled({...base,RAW_V589_RELAY_URL:"http://example.com"}),false);
 assert.equal(enabled(base),true);
});
test("V606 user-selected audio is sent only through fixed authenticated endpoint",async()=>{
 let handler;const events={};
 const owner={isDestroyed:()=>false};
 const browser={fromWebContents:()=>owner};
 const win={getURL:()=>"file:///raw/index.html"};
 const ipc={handle:(id,fn)=>{events.id=id;handler=fn;}};
 const picker={showOpenDialog:async()=>({canceled:false,filePaths:[process.platform==="win32"?"C:\\Audio\\mix.wav":"/tmp/mix.wav"]})};
 let sent;
 const registered=register({ipcMain:ipc,BrowserWindow:browser,dialog:picker,
  appUrl:"file:///raw/index.html",env:base,
  send:async opts=>{sent=opts;return {jobId:"job",sha256:"f".repeat(64),size:4000,name:"mix.wav"};}});
 assert.equal(registered,true);
 assert.equal(events.id,"raw-v606-private-audio-upload");
 const res=await handler({sender:win});
 assert.equal(res.ok,true);
 assert.equal(res.status,"UPLOADED_TO_RELAY_PENDING_STUDIO_ACK");
 assert.equal(sent.url,base.RAW_V589_RELAY_URL);
 assert.equal(sent.token,base.RAW_V589_CLIENT_TOKEN);
 assert.equal(sent.sessionId,base.RAW_V589_SESSION_ID);
});
test("V606 denies untrusted renderer before opening picker",async()=>{
 let handler,picks=0;
 register({ipcMain:{handle:(_,fn)=>handler=fn},
  BrowserWindow:{fromWebContents:()=>({isDestroyed:()=>false})},
  dialog:{showOpenDialog:async()=>{picks++;return {};}},
  appUrl:"file:///raw/index.html",env:base});
 const r=await handler({sender:{getURL:()=>"https://evil.example/"}});
 assert.deepEqual(r,{ok:false,code:"UNTRUSTED_RENDERER"});
 assert.equal(picks,0);
});
