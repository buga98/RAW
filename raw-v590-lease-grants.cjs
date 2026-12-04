/* RAW V5.90 — lease- and identity-bound short-lived audio upload grants.
 * SERVER ONLY. No public trust in sessionId, renderer role, or UUID.
 * Real deployment MUST inject Firebase Admin ID-token verification and a
 * trusted Firestore studio-lease reader; unsafe standalone mode is forbidden.
 */
"use strict";
const crypto=require("node:crypto");
const SESSION=/^[A-Za-z0-9_-]{10,80}$/;
const UID=/^[A-Za-z0-9_-]{1,128}$/;
const STUDIO=/^[A-Za-z0-9_-]{4,96}$/;
const TOKEN=/^[A-Za-z0-9_-]{43,256}$/;
function isToken(s){return typeof s==="string"&&TOKEN.test(s);}
function parseBearer(header){
 if(typeof header!=="string"||!header.startsWith("Bearer "))return null;
 const token=header.slice(7);
 return isToken(token)?token:null;
}
function equal(a,b){
 if(typeof a!=="string"||typeof b!=="string")return false;
 const x=Buffer.from(a),y=Buffer.from(b);
 return x.length===y.length&&crypto.timingSafeEqual(x,y);
}
function digest(s){return crypto.createHash("sha256").update(s).digest("hex");}
function code(message,status=403){const e=new Error(message);e.code=message;e.status=status;throw e;}
function leaseOkay(lease,{ownerUid,sessionId,studioId,epoch}={}){
 return lease&&lease.status==="active"&&lease.studioId===studioId&&
  lease.sessionId===sessionId&&lease.ownerUid===ownerUid&&
  Number.isSafeInteger(lease.epoch)&&lease.epoch>0&&
  (epoch===undefined||lease.epoch===epoch);
}
function createLeaseGrants({verifyIdToken,readStudioLease,studioSecret,studioId,
 now=()=>Date.now(),ttlMs=180000,maxGrants=256}={}){
 if(typeof verifyIdToken!=="function"||typeof readStudioLease!=="function"||
  !isToken(studioSecret)||typeof studioId!=="string"||!STUDIO.test(studioId))
  code("TRUSTED_PROVIDERS_REQUIRED",503);
 if(!Number.isSafeInteger(ttlMs)||ttlMs<10000||ttlMs>300000||
    !Number.isSafeInteger(maxGrants)||maxGrants<1||maxGrants>4096)
  code("INVALID_GRANT_POLICY",500);
 const grants=new Map();
 function clean(){
  for(const [hash,g]of grants)if(now()>=g.expiresAt)grants.delete(hash);
 }
 async function currentLease(){
  const l=await readStudioLease(studioId);
  if(!l||l.studioId!==studioId)return null;
  return l;
 }
 async function issue({idToken,sessionId}={}){
  if(typeof sessionId!=="string"||!SESSION.test(sessionId))
   code("INVALID_SESSION",400);
  if(typeof idToken!=="string"||idToken.length<10||idToken.length>8192)
   code("UNAUTHORIZED",401);
  let identity;
  try{identity=await verifyIdToken(idToken);}catch{code("UNAUTHORIZED",401);}
  const uid=identity?.uid;
  if(typeof uid!=="string"||!UID.test(uid)||identity.email_verified!==true||
   identity.disabled===true||identity.rawAccessDisabled===true)
   code("UNAUTHORIZED",401);
  const lease=await currentLease();
  if(!leaseOkay(lease,{ownerUid:uid,sessionId,studioId}))
   code("NOT_SESSION_OWNER",403);
  clean();
  if(grants.size>=maxGrants)code("TOO_MANY_ACTIVE_GRANTS",429);
  const token=crypto.randomBytes(48).toString("base64url");
  const expiresAt=now()+ttlMs;
  grants.set(digest(token),{sessionId,ownerUid:uid,epoch:lease.epoch,expiresAt});
  return {token,sessionId,expiresAt,scope:"original-audio:upload",studioId};
 }
 async function authorizeUpload(header,sessionId){
  const token=parseBearer(header);
  if(!token)code("UNAUTHORIZED",401);
  clean();
  const g=grants.get(digest(token));
  if(!g||g.sessionId!==sessionId||now()>=g.expiresAt)
   code("GRANT_INVALID_OR_EXPIRED",403);
  const lease=await currentLease();
  if(!leaseOkay(lease,{ownerUid:g.ownerUid,sessionId:g.sessionId,
      studioId,epoch:g.epoch}))
   code("STUDIO_LEASE_REVOKED",403);
  return Object.freeze({role:"client",ownerUid:g.ownerUid,
    sessionId:g.sessionId,epoch:g.epoch,expiresAt:g.expiresAt});
 }
 async function authorizeStudio(header,{sessionId}={}){
  if(!equal(parseBearer(header),studioSecret))code("UNAUTHORIZED_STUDIO",401);
  const lease=await currentLease();
  if(!lease||lease.status!=="active"||lease.studioId!==studioId||
    !SESSION.test(lease.sessionId))
   code("STUDIO_NOT_RESERVED",409);
  if(sessionId!==undefined&&lease.sessionId!==sessionId)
   code("STALE_STUDIO_SESSION",403);
  return Object.freeze({role:"studio",sessionId:lease.sessionId,epoch:lease.epoch});
 }
 function revokeSession(sessionId){
  for(const [hash,g] of grants)if(g.sessionId===sessionId)grants.delete(hash);
 }
 return Object.freeze({issue,authorizeUpload,authorizeStudio,revokeSession,
  // This is NOT a durable ledger or lease store; the source of truth
  // is the injected trusted Firestore lease reader.
  getGrantCount:()=>{clean();return grants.size;}});
}
module.exports={createLeaseGrants,leaseOkay,parseBearer};
