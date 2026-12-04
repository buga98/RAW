/* RAW V5.90 Mac: authenticated grant request before RAW V589 WAV upload.
 * Caller must obtain Firebase ID token via real signed-in Firebase Auth SDK.
 * Do not persist the short-lived capability outside process memory.
 */
"use strict";
const {endpoint,sendAudio}=require("./raw-v589-send-audio.cjs");
const SESSION=/^[A-Za-z0-9_-]{10,80}$/;
async function requestUploadGrant({url,idToken,sessionId,
 fetchImpl=fetch,allowLoopbackHttp=false}={}){
 const base=endpoint(url,{allowLoopbackHttp});
 if(typeof idToken!=="string"||idToken.length<10||idToken.length>8192)
  throw Error("FIREBASE_ID_TOKEN_REQUIRED");
 if(typeof sessionId!=="string"||!SESSION.test(sessionId))
  throw Error("INVALID_SESSION");
 const response=await fetchImpl(base+"/v590/grants",{
  method:"POST",redirect:"error",signal:AbortSignal.timeout(20000),
  headers:{"content-type":"application/json","cache-control":"no-store"},
  body:JSON.stringify({idToken,sessionId})
 });
 const result=await response.json();
 if(response.status!==201||result.ok!==true||result.sessionId!==sessionId||
    result.scope!=="original-audio:upload"||
    typeof result.token!=="string"||
    !/^[A-Za-z0-9_-]{43,256}$/.test(result.token))
  throw Error("GRANT_REJECTED_"+String(result.code||response.status));
 return {token:result.token,sessionId,expiresAt:result.expiresAt};
}
async function sendWithSession({url,idToken,sessionId,file,fetchImpl=fetch,
 allowLoopbackHttp=false}={}){
 const g=await requestUploadGrant({url,idToken,sessionId,fetchImpl,allowLoopbackHttp});
 // Grant expires quickly. For a long upload the server checks the active lease
 // again at commit; retry requires a fresh grant rather than recycling an old one.
 return sendAudio({url,token:g.token,sessionId,file,fetchImpl,allowLoopbackHttp});
}
module.exports={requestUploadGrant,sendWithSession};
