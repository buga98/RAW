"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const os=require("node:os");
const path=require("node:path");
const crypto=require("node:crypto");
const {createDeliveryRegistry,safeManifest}=require("../raw-v587-master-delivery.cjs");
const {createMasterDownloadHandler}=require("../raw-v587-master-download-http.cjs");
const uid="uid_123456789012",sessionId="session_12345678";
function fixture(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),"raw-v587-"));
 const filename="finished_test.wav";
 const contents=Buffer.alloc(64);
 contents.write("RIFF",0);contents.write("WAVE",8);
 fs.writeFileSync(path.join(root,filename),contents);
 const manifest={sessionId,ownerUid:uid,filename,sha256:crypto.createHash("sha256").update(contents).digest("hex"),
  bytes:contents.length,sampleRate:48000,channels:2,bits:24,captureVerified:true,state:"completed"};
 return {root,manifest,contents,cleanup:()=>fs.rmSync(root,{recursive:true,force:true})};
}
test("V587 blocks unverified and caller-chosen master paths",()=>{
 const f=fixture();try{
  assert.throws(()=>safeManifest({...f.manifest,captureVerified:false}),/UNVERIFIED_MASTER/);
  assert.throws(()=>safeManifest({...f.manifest,filename:"../master.wav"}),/UNVERIFIED_MASTER/);
  assert.throws(()=>safeManifest({...f.manifest,filename:"C:\\\\master.wav"}),/UNVERIFIED_MASTER/);
  assert.throws(()=>safeManifest({...f.manifest,state:"queued"}),/UNVERIFIED_MASTER/);
 }finally{f.cleanup();}
});
test("V587 studio-master registry fails closed on tampering, one-time ticket, and identity",async()=>{
 const f=fixture();try{
  let now=1000;
  const r=createDeliveryRegistry({root:f.root,clock:()=>now,ttlMs:1000});
  await assert.rejects(r.publish({manifest:f.manifest,fileName:f.manifest.filename}),/WORKER_ATTESTATION_REQUIRED/);
  const x=await r.publish({manifest:f.manifest,fileName:f.manifest.filename,authorizedStudioWorker:true});
  assert.equal(r.pending(),1);
  await assert.rejects(r.claim({ticket:x.ticket,ownerUid:"wrong_12345678",sessionId}),/DELIVERY_OWNER_MISMATCH/);
  assert.equal(r.pending(),1);
  const success=await r.claim({ticket:x.ticket,ownerUid:uid,sessionId});
  assert.equal(success.manifest.sha256,f.manifest.sha256);
  assert.equal(r.pending(),0);
  await assert.rejects(r.claim({ticket:x.ticket,ownerUid:uid,sessionId}),/DELIVERY_NOT_FOUND/);
  const y=await r.publish({manifest:f.manifest,fileName:f.manifest.filename,authorizedStudioWorker:true});
  now=2100;
  await assert.rejects(r.claim({ticket:y.ticket,ownerUid:uid,sessionId}),/DELIVERY_EXPIRED/);
  now=3000;
  const z=await r.publish({manifest:f.manifest,fileName:f.manifest.filename,authorizedStudioWorker:true});
  fs.writeFileSync(path.join(f.root,f.manifest.filename),Buffer.alloc(64,1));
  await assert.rejects(r.claim({ticket:z.ticket,ownerUid:uid,sessionId}),/MASTER_CHANGED/);
 }finally{f.cleanup();}
});
test("V587 download handler requires verified identity before claiming master",async()=>{
 const actions=[],registry={claim:async()=>{actions.push("claim");throw Error("must not reach");}};
 const handler=createMasterDownloadHandler({registry,verifyIdentity:async()=>{throw Error("bad token")}});
 const req={method:"GET",url:"/api/v587/masters/"+sessionId,
   headers:{"x-raw-download-ticket":"a".repeat(40),authorization:"Bearer bogus"}};
 const res={headersSent:false,setHeader(){},writeHead(status){this.statusCode=status;},
  end(body){this.body=JSON.parse(body)}};
 await handler(req,res);
 assert.equal(res.statusCode,401);
 assert.equal(res.body.code,"UNAUTHORIZED");
 assert.deepEqual(actions,[]);
});
test("V587 workflow hooks real timeline but never unlocks fake processed master",()=>{
 const src=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
 const index=src("index.html"),ui=src("raw-v587-studio-workflow.js");
 assert.match(index,/raw-source-region-change/);
 assert.match(index,/raw-v587-studio-workflow\.js/);
 assert.match(index,/raw-v587-studio-workflow\.css/);
 assert.match(ui,/addEventListener\("raw-source-region-change"/);
 assert.match(ui,/downloadLocalSourceRegionWav/);
 assert.match(ui,/rawV587StudioExport"\)\.disabled=true/);
 assert.match(ui,/studioV573\("status"\)/);
 assert.match(ui,/info\?\.testMode!==true/);
});

test("V587 local HTTP transport streams verified mock WAV once, without trusting user paths",async()=>{
 const http=require("node:http");
 const f=fixture();
 const r=createDeliveryRegistry({root:f.root});
 let server;
 try{
  const ticket=await r.publish({manifest:f.manifest,fileName:f.manifest.filename,authorizedStudioWorker:true});
  const handler=createMasterDownloadHandler({registry:r,
   verifyIdentity:async authorization=>{
    if(authorization!=="Bearer verified_test_identity")throw Error("UNAUTHORIZED");
    return {uid};
   }});
  server=http.createServer((req,res)=>{void handler(req,res)});
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const port=server.address().port;
  const url="http://127.0.0.1:"+port+"/api/v587/masters/"+sessionId;
  const headers={authorization:"Bearer verified_test_identity","x-raw-download-ticket":ticket.ticket};
  const response=await fetch(url,{headers});
  assert.equal(response.status,200);
  assert.equal(response.headers.get("content-type"),"audio/wav");
  assert.equal(response.headers.get("x-raw-sha256"),f.manifest.sha256);
  assert.deepEqual(Buffer.from(await response.arrayBuffer()),f.contents);
  const retry=await fetch(url,{headers});
  assert.equal(retry.status,404);
 }finally{
  if(server)await new Promise(resolve=>server.close(resolve));
  f.cleanup();
 }
});
