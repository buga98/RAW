"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs/promises");
const path=require("node:path");
const os=require("node:os");
const crypto=require("node:crypto");
const {createLeaseGrants}=require("../raw-v590-lease-grants.cjs");
const {makeRelay}=require("../raw-v589-secure-audio-relay.cjs");
const {sendWithSession,requestUploadGrant}=require("../raw-v590-grant-upload-client.cjs");
const {pullOnce}=require("../raw-v589-studio-receive.cjs");
const secret=()=>crypto.randomBytes(48).toString("base64url");
const studioId="raw-studio-1",sessionId="raw-session-2026",ownerUid="owner-uid-1";
const track=()=>{
 const b=Buffer.alloc(44+8192);
 b.write("RIFF",0);b.writeUInt32LE(b.length-8,4);
 b.write("WAVEfmt ",8);b.writeUInt32LE(16,16);
 b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);
 b.writeUInt32LE(48000,24);b.writeUInt32LE(192000,28);
 b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);
 b.write("data",36);b.writeUInt32LE(b.length-44,40);
 for(let i=44;i<b.length;i++)b[i]=(i*7)%251;
 return b;
};
test("V590 grants are bound to owner, studio, session and fencing epoch",async()=>{
 let time=100000;
 let lease={studioId,status:"active",sessionId,ownerUid,epoch:1};
 const auth=createLeaseGrants({studioId,studioSecret:secret(),
   now:()=>time,ttlMs:10000,
   verifyIdToken:async s=>{
    if(s==="valid-owner-jwt")return {uid:ownerUid,email_verified:true};
    if(s==="valid-stranger-jwt")return {uid:"stranger",email_verified:true};
    if(s==="unverified-jwt")return {uid:ownerUid,email_verified:false};
    throw Error("bad signature");
   },readStudioLease:async()=>lease});
 await assert.rejects(auth.issue({idToken:"valid-stranger-jwt",sessionId}),/NOT_SESSION_OWNER/);
 await assert.rejects(auth.issue({idToken:"unverified-jwt",sessionId}),/UNAUTHORIZED/);
 await assert.rejects(auth.issue({idToken:"valid-owner-jwt",sessionId:"other-session-2026"}),/NOT_SESSION_OWNER/);
 const grant=await auth.issue({idToken:"valid-owner-jwt",sessionId});
 assert.equal(grant.scope,"original-audio:upload");
 assert.equal(grant.expiresAt,110000);
 await assert.rejects(auth.authorizeUpload("Bearer "+grant.token,"other-session-2026"),/GRANT_INVALID/);
 assert.equal((await auth.authorizeUpload("Bearer "+grant.token,sessionId)).ownerUid,ownerUid);
 lease={...lease,epoch:2};
 await assert.rejects(auth.authorizeUpload("Bearer "+grant.token,sessionId),/STUDIO_LEASE_REVOKED/);
 lease={...lease,epoch:1};
 time=110001;
 await assert.rejects(auth.authorizeUpload("Bearer "+grant.token,sessionId),/GRANT_INVALID_OR_EXPIRED/);
 const g2=await auth.issue({idToken:"valid-owner-jwt",sessionId});
 auth.revokeSession(sessionId);
 await assert.rejects(auth.authorizeUpload("Bearer "+g2.token,sessionId),/GRANT_INVALID/);
});
test("V590 relay end-to-end: owner uploads; Windows gets identical WAV; new lease invalidates access",async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),"raw-v590-"));
 const studioSecret=secret();
 let lease={studioId,status:"active",sessionId,ownerUid,epoch:1};
 const access=createLeaseGrants({studioId,studioSecret,
  verifyIdToken:async token=>{
   if(token==="valid-owner-jwt")return {uid:ownerUid,email_verified:true};
   if(token==="valid-stranger-jwt")return {uid:"stranger",email_verified:true};
   throw Error("NO_VALID_IDENTITY");
  },readStudioLease:async()=>lease});
 const {server}=makeRelay({access,storageDir:path.join(root,"relay")});
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 try{
  const url="http://127.0.0.1:"+server.address().port;
  const file=path.join(root,"test-track.wav"),bytes=track();
  await fs.writeFile(file,bytes);
  const grant=await requestUploadGrant({url,idToken:"valid-owner-jwt",
    sessionId,allowLoopbackHttp:true});
  assert.equal(grant.sessionId,sessionId);
  await assert.rejects(requestUploadGrant({url,idToken:"valid-stranger-jwt",
    sessionId,allowLoopbackHttp:true}),/GRANT_REJECTED/);
  const unauthorizedStudio=await fetch(url+"/v589/jobs",{
   headers:{authorization:"Bearer "+grant.token}});
  assert.equal(unauthorizedStudio.status,401);
  const upload=await sendWithSession({url,idToken:"valid-owner-jwt",sessionId,
   file,allowLoopbackHttp:true});
  assert.equal(upload.sha256,crypto.createHash("sha256").update(bytes).digest("hex"));
  const pulled=await pullOnce({url,studioToken:studioSecret,
   sessionId,outputDir:path.join(root,"studio"),allowLoopbackHttp:true});
  assert.equal(pulled.status,"received");
  assert.deepEqual(await fs.readFile(pulled.file),bytes);
  // New uploads are allowed after confirmed Windows-side ACK.
  const second=await sendWithSession({url,idToken:"valid-owner-jwt",sessionId,
   file,allowLoopbackHttp:true});
  assert.equal(second.sha256,upload.sha256);
  const secondPull=await pullOnce({url,studioToken:studioSecret,
   followLiveLease:true,outputDir:path.join(root,"studio"),allowLoopbackHttp:true});
  assert.equal(secondPull.status,"received");
  assert.equal(secondPull.sessionId,sessionId);
  lease={...lease,status:"idle",ownerUid:null,sessionId:null};
  await assert.rejects(access.authorizeUpload("Bearer "+grant.token,sessionId),/STUDIO_LEASE_REVOKED/);
  const denied=await fetch(url+"/v589/jobs",{
   headers:{authorization:"Bearer "+studioSecret}});
  assert.equal(denied.status,409);
 }finally{await new Promise(r=>server.close(r));await fs.rm(root,{force:true,recursive:true});}
});
test("V590 server fails closed when identity provider or lease adapter are missing",()=>{
 assert.throws(()=>createLeaseGrants({studioId,studioSecret:secret()}),/TRUSTED_PROVIDERS_REQUIRED/);
 assert.throws(()=>makeRelay({access:{},storageDir:"/tmp"}),/INVALID_LEASE_ACCESS_ADAPTER/);
});
