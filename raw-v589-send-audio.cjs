/* RAW V5.89 — Mac/Windows original-audio sender to private HTTPS relay.
 * Studio will independently verify SHA-256 after downloading.
 */
"use strict";
const fs=require("node:fs");
const fsp=require("node:fs/promises");
const crypto=require("node:crypto");
const path=require("node:path");
const {Readable}=require("node:stream");
const {safeName,MAX_BYTES}=require("./raw-v589-secure-audio-relay.cjs");
function endpoint(base,{allowLoopbackHttp=false}={}){
 const u=new URL(base);
 if(u.username||u.password||u.search||u.hash)throw Error("INVALID_RELAY_URL");
 const local=u.protocol==="http:"&&allowLoopbackHttp&&["localhost","127.0.0.1","[::1]"].includes(u.hostname);
 if(u.protocol!=="https:"&&!local)throw Error("HTTPS_REQUIRED");
 if(u.pathname!=="/"&&u.pathname!=="")throw Error("INVALID_RELAY_URL_PATH");
 return u.origin;
}
async function sha256(file){
 const h=crypto.createHash("sha256");
 for await(const part of fs.createReadStream(file))h.update(part);
 return h.digest("hex");
}
async function sendAudio({url,token,sessionId,file,fetchImpl=fetch,allowLoopbackHttp=false}){
 const base=endpoint(url,{allowLoopbackHttp});
 if(typeof token!=="string"||token.length<43||!/^[a-zA-Z0-9_-]+$/.test(token))
  throw Error("INVALID_CLIENT_TOKEN");
 if(!/^[a-zA-Z0-9_-]{10,80}$/.test(sessionId))throw Error("INVALID_SESSION");
 const stat=await fsp.stat(file);
 if(!stat.isFile()||stat.size<44||stat.size>MAX_BYTES)throw Error("INVALID_AUDIO_SIZE");
 const name=safeName(path.basename(file));
 if(!name)throw Error("UNSUPPORTED_AUDIO_FILENAME");
 const hash=await sha256(file);
 const body=fs.createReadStream(file);
 // Authentication token in header only: never in URL or filename.
 const response=await fetchImpl(base+"/v589/upload",{
  method:"POST",redirect:"error",duplex:"half",
  headers:{"Authorization":"Bearer "+token,
   "Content-Type":"application/octet-stream","Content-Length":String(stat.size),
   "X-RAW-Session-ID":sessionId,"X-RAW-SHA256":hash,"X-RAW-Filename":name},
  body:Readable.toWeb(body),signal:AbortSignal.timeout(300000)
 });
 const data=await response.json();
 if(response.status!==201||data.ok!==true||data.sha256!==hash||data.size!==stat.size)
  throw Error("UPLOAD_FAILED: "+String(data.code||response.status));
 return {jobId:data.jobId,sha256:hash,size:stat.size,name,sessionId};
}
if(require.main===module){
 const file=process.argv[2];
 if(!file){console.error("Usage: node raw-v589-send-audio.cjs /path/to/track.wav");process.exitCode=2;}
 else sendAudio({url:process.env.RAW_V589_RELAY_URL,token:process.env.RAW_V589_CLIENT_TOKEN,
   sessionId:process.env.RAW_V589_SESSION_ID,file})
  .then(r=>console.log(JSON.stringify({ok:true,...r},null,2)))
  .catch(e=>{console.error("RAW secure upload failed:",e.message);process.exitCode=1;});
}
module.exports={endpoint,sha256,sendAudio};
