/* RAW V5.89 — Studio PULLS original audio over authenticated HTTPS.
 * No Windows inbound public ports, no ASIO or analog master claim.
 */
"use strict";
const fs=require("node:fs");
const fsp=require("node:fs/promises");
const path=require("node:path");
const crypto=require("node:crypto");
const {Readable,Transform}=require("node:stream");
const {pipeline}=require("node:stream/promises");
const {endpoint}=require("./raw-v589-send-audio.cjs");
const {MAX_BYTES,safeName}=require("./raw-v589-secure-audio-relay.cjs");
async function pullOnce({url,studioToken,sessionId,outputDir,fetchImpl=fetch,
 allowLoopbackHttp=false,followLiveLease=false}){
 const base=endpoint(url,{allowLoopbackHttp});
 if(typeof studioToken!=="string"||!/^[a-zA-Z0-9_-]{43,256}$/.test(studioToken))
  throw Error("INVALID_STUDIO_TOKEN");
 if(!followLiveLease&&!/^[A-Za-z0-9_-]{10,80}$/.test(sessionId))
  throw Error("INVALID_SESSION");
 if(!path.isAbsolute(outputDir))throw Error("ABSOLUTE_OUTPUT_DIR_REQUIRED");
 const headers={Authorization:"Bearer "+studioToken};
 const opts={headers,redirect:"error",signal:AbortSignal.timeout(30000)};
 const list=await fetchImpl(base+"/v589/jobs",opts);
 if(list.status!==200)throw Error("POLL_FAILED_"+list.status);
 const payload=await list.json(),job=payload.job;
 if(!payload.ok)throw Error("POLL_NOT_OK");
 if(!job)return {ok:true,status:"empty"};
 if(!/^[A-Za-z0-9_-]{10,80}$/.test(job.sessionId)||
  !followLiveLease&&job.sessionId!==sessionId||
  !/^[a-f0-9-]{36}$/.test(job.jobId)||
  !safeName(job.name)||!/^[a-f0-9]{64}$/.test(job.sha256)||
  !Number.isSafeInteger(job.size)||job.size<44||job.size>MAX_BYTES)
  throw Error("UNTRUSTED_JOB_METADATA");
 await fsp.mkdir(outputDir,{recursive:true,mode:0o700});
 const dst=path.join(outputDir,job.jobId+"-"+job.name);
 const temp=dst+".partial";
 const r=await fetchImpl(base+"/v589/jobs/"+job.jobId+"/audio",{
  ...opts,signal:AbortSignal.timeout(300000)});
 if(r.status!==200||!r.body)throw Error("DOWNLOAD_FAILED_"+r.status);
 if(Number(r.headers.get("content-length"))!==job.size||
    r.headers.get("x-raw-sha256")!==job.sha256)
  throw Error("DOWNLOAD_HEADER_MISMATCH");
 const h=crypto.createHash("sha256");let received=0;
 const verify=new Transform({transform(chunk,_,next){
  received+=chunk.length;
  if(received>MAX_BYTES||received>job.size)return next(Error("OVERSIZE_DOWNLOAD"));
  h.update(chunk);next(null,chunk);
 }});
 try{
  await pipeline(Readable.fromWeb(r.body),verify,
   fs.createWriteStream(temp,{flags:"wx",mode:0o600}));
  if(received!==job.size||h.digest("hex")!==job.sha256)
   throw Error("DOWNLOAD_HASH_OR_SIZE_MISMATCH");
  await fsp.rename(temp,dst);
  const ack=await fetchImpl(base+"/v589/jobs/"+job.jobId+"/ack",{
   method:"POST",headers:{...headers,"content-type":"application/json"},
   body:JSON.stringify({sha256:job.sha256,size:job.size}),
   redirect:"error",signal:AbortSignal.timeout(30000)
  });
  if(ack.status!==200)throw Error("STUDIO_SAVED_BUT_ACK_FAILED_"+ack.status);
  const data=await ack.json();
  if(!data.ok)throw Error("ACK_FAILED");
  return {ok:true,status:"received",file:dst,sha256:job.sha256,size:job.size,
   sessionId:job.sessionId};
 }catch(error){await fsp.rm(temp,{force:true}).catch(()=>{});throw error;}
}
if(require.main===module){
 const opts={url:process.env.RAW_V589_RELAY_URL,
  studioToken:process.env.RAW_V590_STUDIO_TOKEN||process.env.RAW_V589_STUDIO_TOKEN,
  sessionId:process.env.RAW_V589_SESSION_ID,
  followLiveLease:process.env.RAW_V590_FOLLOW_LIVE_LEASE==="1",
  outputDir:process.env.RAW_V589_STUDIO_DIR};
 const poll=process.argv.includes("--poll");
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 (async()=>{do{
  try{const r=await pullOnce(opts);
   if(r.status==="received")console.log("RAW studio received verified audio:",r.file);
   else console.log("RAW studio: no pending upload");
  }catch(e){console.error("RAW studio receive error:",e.message);if(!poll)throw e;}
  if(poll)await sleep(5000);
 }while(poll)})().catch(()=>{process.exitCode=1;});
}
module.exports={pullOnce};
