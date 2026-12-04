"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const path=require("node:path");
const fs=require("node:fs");
const {enabled,register}=require("../raw-v590-electron-audio-upload.cjs");
const repo=path.join(__dirname,"..");
test("V590 Electron upload is TLS-only, explicit opt-in, no renderer-supplied paths",async()=>{
 assert.equal(enabled({RAW_V590_AUDIO_UPLOAD_PILOT:"1",
  RAW_V590_RELAY_URL:"http://example.com"}),false);
 assert.equal(enabled({RAW_V590_AUDIO_UPLOAD_PILOT:"1",
  RAW_V590_RELAY_URL:"https://raw.example.com",RAW_DESKTOP_BETA:"1"}),false);
 const env={RAW_V590_AUDIO_UPLOAD_PILOT:"1",
  RAW_V590_RELAY_URL:"https://raw.example.com"};
 assert.equal(enabled(env),true);
 let handler=null,seen=null,pickerCount=0;
 const ipcMain={handle:(key,fn)=>{assert.equal(key,"raw-v590-pick-and-upload");handler=fn;}};
 const sender={getURL:()=>"file:///raw/index.html"};
 const owner={isDestroyed:()=>false};
 const BrowserWindow={fromWebContents:()=>owner};
 const dialog={showOpenDialog:async()=>{pickerCount++;return {canceled:false,filePaths:[path.resolve("test.wav")]};}};
 const fakeSend=async input=>{seen=input;return {jobId:"test-job-id",sha256:"e".repeat(64),size:444};};
 assert.equal(register({ipcMain,BrowserWindow,dialog,
  appUrl:"file:///raw/index.html",env,send:fakeSend}),true);
 const wrong=await handler({sender:{getURL:()=>"file:///evil.html"}},
  {idToken:"verified-id-token",sessionId:"raw-session-2026",file:"C:/secrets"});
 assert.equal(wrong.code,"UNTRUSTED_RENDERER");
 assert.equal(pickerCount,0);
 const req={idToken:"verified-id-token",sessionId:"raw-session-2026",
  file:"C:/arbitrary-path-ignored.wav",url:"http://evil"};
 const valid=await handler({sender},req);
 assert.equal(valid.ok,true);
 assert.equal(pickerCount,1);
 assert.equal(seen.file,path.resolve("test.wav"));
 assert.equal(seen.url,"https://raw.example.com");
 assert.equal(seen.sessionId,req.sessionId);
 assert.equal(seen.idToken,req.idToken);
});
test("V590 electron and Control Room are connected only through narrow IPC",()=>{
 const preload=fs.readFileSync(path.join(repo,"preload.js"),"utf8");
 const main=fs.readFileSync(path.join(repo,"index.js"),"utf8");
 const html=fs.readFileSync(path.join(repo,"index.html"),"utf8");
 assert.match(preload,/uploadOriginalV590/);
 assert.match(main,/raw-v590-electron-audio-upload\.cjs/);
 assert.match(html,/ensureV590UploadButton/);
 assert.match(html,/getIdToken\(true\)/);
 assert.match(html,/uploadOriginalV590\(idToken,activeSessionId\)/);
});
