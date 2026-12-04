/* RAW V5.87 — trusted STUDIO master-delivery contract (not a public endpoint).
 * The studio-side audio worker alone may register a completed WAV capture.
 * No frontend-controlled file path, unverified analog claim, or billing grant.
 * HTTP transport, owner authentication and TLS must be supplied separately.
 */
"use strict";
const fs=require("node:fs");
const path=require("node:path");
const crypto=require("node:crypto");
const MAX_WAV_BYTES=4*1024*1024*1024;
function reject(code){const e=new Error(code);e.code=code;throw e;}
function safeId(id){return typeof id==="string"&&/^[a-zA-Z0-9_-]{12,80}$/.test(id);}
function safeDigest(value){return typeof value==="string"&&/^[a-f0-9]{64}$/.test(value);}
function safeManifest(input){
 if(!input||typeof input!=="object"||Array.isArray(input))reject("INVALID_MANIFEST");
 const allowed=new Set(["sessionId","ownerUid","filename","sha256","bytes","sampleRate","channels","bits","captureVerified","state"]);
 if(Object.keys(input).some(k=>!allowed.has(k)))reject("UNEXPECTED_MANIFEST_FIELD");
 if(!safeId(input.sessionId)||!safeId(input.ownerUid)||!safeDigest(input.sha256)||
    typeof input.filename!=="string"||!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,100}\.wav$/i.test(input.filename)||
    input.filename==="."||input.filename===".."||
    !Number.isSafeInteger(input.bytes)||input.bytes<44||input.bytes>MAX_WAV_BYTES||
    ![44100,48000,88200,96000,176400,192000].includes(input.sampleRate)||
    input.channels!==2||![16,24,32].includes(input.bits)||
    input.state!=="completed"||input.captureVerified!==true)
   reject("UNVERIFIED_MASTER");
 return Object.freeze({...input});
}
async function sha256File(file){
 const hash=crypto.createHash("sha256");
 const stream=fs.createReadStream(file);
 for await(const chunk of stream)hash.update(chunk);
 return hash.digest("hex");
}
function createDeliveryRegistry({root,clock=()=>Date.now(),ttlMs=5*60*1000}={}){
 if(typeof root!=="string"||!path.isAbsolute(root)||!Number.isSafeInteger(ttlMs)||ttlMs<1000||ttlMs>900000)
  reject("INVALID_DELIVERY_CONFIG");
 const base=fs.realpathSync(root);
 const records=new Map();
 function fullPath(name){return path.join(base,name);}
 // Canonicalize both paths through the SAME realpath implementation.
 // On Windows sync/async native paths may differ in namespace prefix or case.
 async function withinRoot(real){
  const canonicalRoot=await fs.promises.realpath(base);
  const normalize=p=>process.platform==="win32"
   ?path.normalize(p).toLowerCase():path.normalize(p);
  return normalize(path.dirname(real))===normalize(canonicalRoot);
 }
 async function publish({manifest,fileName,authorizedStudioWorker=false}={}){
  if(authorizedStudioWorker!==true)reject("WORKER_ATTESTATION_REQUIRED");
  const m=safeManifest(manifest);
  if(fileName!==m.filename)reject("DELIVERY_FILENAME_MISMATCH");
  const file=fullPath(m.filename);
  const real=await fs.promises.realpath(file).catch(()=>reject("MASTER_FILE_MISSING"));
  if(!(await withinRoot(real)))reject("DELIVERY_OUTSIDE_ROOT");
  const stat=await fs.promises.stat(real);
  if(!stat.isFile()||stat.size!==m.bytes)reject("MASTER_SIZE_MISMATCH");
  if((await sha256File(real))!==m.sha256)reject("MASTER_HASH_MISMATCH");
  // Random bearer ticket. The server must authenticate the user and
  // check owner UID before handing out the token. Never expose in URLs/logs.
  const ticket=crypto.randomBytes(32).toString("base64url");
  records.set(ticket,{manifest:m,file:real,expires:clock()+ttlMs});
  return Object.freeze({ticket,expiresAt:clock()+ttlMs,sessionId:m.sessionId});
 }
 async function claim({ticket,ownerUid,sessionId}={}){
  if(typeof ticket!=="string"||!safeId(ownerUid)||!safeId(sessionId))reject("INVALID_DELIVERY_REQUEST");
  const record=records.get(ticket);
  if(!record)reject("DELIVERY_NOT_FOUND");
  if(clock()>record.expires){records.delete(ticket);reject("DELIVERY_EXPIRED");}
  if(record.manifest.ownerUid!==ownerUid||record.manifest.sessionId!==sessionId)
   reject("DELIVERY_OWNER_MISMATCH");
  // One-time claim prevents reusing credentials for multiple downloads.
  records.delete(ticket);
  const real=await fs.promises.realpath(record.file).catch(()=>reject("MASTER_FILE_MISSING"));
  if(real!==record.file||!(await withinRoot(real)))reject("MASTER_FILE_CHANGED");
  const stat=await fs.promises.stat(real);
  if(!stat.isFile()||stat.size!==record.manifest.bytes||
     (await sha256File(real))!==record.manifest.sha256)reject("MASTER_CHANGED");
  return Object.freeze({manifest:record.manifest,stream:()=>fs.createReadStream(real)});
 }
 return Object.freeze({publish,claim,pending:()=>records.size});
}
module.exports={createDeliveryRegistry,safeManifest,sha256File,MAX_WAV_BYTES};
