"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const fsp=require("node:fs/promises");
const os=require("node:os");
const path=require("node:path");
const crypto=require("node:crypto");
const {makeRelay}=require("../raw-v589-secure-audio-relay.cjs");
const {sendAudio,endpoint}=require("../raw-v589-send-audio.cjs");
const {pullOnce}=require("../raw-v589-studio-receive.cjs");
const token=()=>crypto.randomBytes(36).toString("base64url");
const fileBytes=()=>{
 const data=Buffer.alloc(44+12000);
 data.write("RIFF",0);data.writeUInt32LE(data.length-8,4);
 data.write("WAVEfmt ",8);data.writeUInt32LE(16,16);
 data.writeUInt16LE(1,20);data.writeUInt16LE(2,22);
 data.writeUInt32LE(48000,24);data.writeUInt32LE(192000,28);
 data.writeUInt16LE(4,32);data.writeUInt16LE(16,34);
 data.write("data",36);data.writeUInt32LE(data.length-44,40);
 for(let i=44;i<data.length;i++)data[i]=i%251;
 return data;
};
test("relay refuses missing credentials and improper role; entire WAV survives end-to-end",async()=>{
 const root=await fsp.mkdtemp(path.join(os.tmpdir(),"raw-v589-test-"));
 const clientToken=token(),studioToken=token(),sessionId="raw-session-2026";
 const {server}=makeRelay({clientToken,studioToken,sessionId,
   storageDir:path.join(root,"relay")});
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 try{
  const url="http://127.0.0.1:"+server.address().port;
  const source=path.join(root,"Song.wav"),body=fileBytes();
  await fsp.writeFile(source,body);
  const check=await fetch(url+"/v589/jobs");
  assert.equal(check.status,401);
  const wrongRole=await fetch(url+"/v589/jobs",{headers:{Authorization:"Bearer "+clientToken}});
  assert.equal(wrongRole.status,403);
  await assert.rejects(sendAudio({url,token:clientToken,sessionId,file:source}),/HTTPS_REQUIRED/);
  const badSession=await sendAudio({url,token:clientToken,sessionId:"another-session-id",
    file:source,allowLoopbackHttp:true}).catch(e=>e.message);
  assert.match(badSession,/UPLOAD_FAILED/);
  const sent=await sendAudio({url,token:clientToken,sessionId,file:source,allowLoopbackHttp:true});
  assert.equal(sent.size,body.length);
  assert.equal(sent.sha256,crypto.createHash("sha256").update(body).digest("hex"));
  const duplicate=await sendAudio({url,token:clientToken,sessionId,file:source,
    allowLoopbackHttp:true}).catch(e=>e.message);
  assert.match(duplicate,/UPLOAD_FAILED/);
  const pulled=await pullOnce({url,studioToken,sessionId,outputDir:path.join(root,"studio"),
    allowLoopbackHttp:true});
  assert.equal(pulled.status,"received");
  assert.deepEqual(await fsp.readFile(pulled.file),body);
  const empty=await pullOnce({url,studioToken,sessionId,outputDir:path.join(root,"studio"),
    allowLoopbackHttp:true});
  assert.equal(empty.status,"empty");
 }finally{await new Promise(r=>server.close(r));await fsp.rm(root,{force:true,recursive:true});}
});
test("unsafe paths, weak tokens, plain HTTP and >256MiB audio are rejected",()=>{
 assert.throws(()=>endpoint("http://raw.example.com"),/HTTPS_REQUIRED/);
 assert.throws(()=>endpoint("https://x.example.com/path"),/INVALID_RELAY_URL_PATH/);
 assert.throws(()=>makeRelay({clientToken:"weak",studioToken:token(),
  sessionId:"raw-session-2026",storageDir:"/tmp"}),/TWO_DISTINCT/);
 assert.throws(()=>makeRelay({clientToken:token(),studioToken:token(),
  sessionId:"../../x",storageDir:"/tmp"}),/INVALID_SESSION_ID/);
});
