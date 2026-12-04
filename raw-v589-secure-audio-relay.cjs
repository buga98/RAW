/* RAW V5.89 — authenticated, bounded, disk-backed ORIGINAL audio relay.
 * INTERNET DEPLOYMENT: listen on 127.0.0.1; put behind authenticated HTTPS
 * reverse proxy. NO public HTTP port; no USB/ASIO/capture operations here.
 * Single-studio single-session pilot; NOT production identity/wallet/leases.
 */
"use strict";
const http=require("node:http");
const fs=require("node:fs");
const fsp=require("node:fs/promises");
const path=require("node:path");
const crypto=require("node:crypto");
const {pipeline}=require("node:stream/promises");
const MAX_BYTES=256*1024*1024;
const SESSION=/^[a-zA-Z0-9_-]{10,80}$/;
const HEX=/^[a-f0-9]{64}$/;
function secret(v){return typeof v==="string"&&/^[A-Za-z0-9_-]{43,256}$/.test(v);}
function validConfig(o){
 if(o.access){
  if(typeof o.access.issue!=="function"||
   typeof o.access.authorizeUpload!=="function"||
   typeof o.access.authorizeStudio!=="function")
   throw Error("INVALID_LEASE_ACCESS_ADAPTER");
 }else{
  if(!secret(o.clientToken)||!secret(o.studioToken)||o.clientToken===o.studioToken)
   throw Error("TWO_DISTINCT_STRONG_TOKENS_REQUIRED");
  if(!SESSION.test(o.sessionId))throw Error("INVALID_SESSION_ID");
 }
 if(!path.isAbsolute(o.storageDir))throw Error("ABSOLUTE_STORAGE_DIR_REQUIRED");
}
function auth(header,token){
 if(typeof header!=="string"||!header.startsWith("Bearer "))return false;
 const a=Buffer.from(header.slice(7)),b=Buffer.from(token);
 return a.length===b.length&&crypto.timingSafeEqual(a,b);
}
function response(res,status,json){
 res.writeHead(status,{"content-type":"application/json; charset=utf-8",
  "cache-control":"no-store","x-content-type-options":"nosniff","referrer-policy":"no-referrer"});
 res.end(JSON.stringify(json));
}
function safeName(raw){
 if(typeof raw!=="string"||raw.length<5||raw.length>140||
  !/^[a-zA-Z0-9][a-zA-Z0-9. _-]*\.(wav|wave|aif|aiff|mp3)$/i.test(raw)||
  raw==="."||raw===".."||raw.includes("..")||/[\/\\]/.test(raw))return null;
 return raw;
}
function makeRelay({clientToken,studioToken,sessionId,storageDir,maxBytes=MAX_BYTES,access=null}){
 validConfig({clientToken,studioToken,sessionId,storageDir,access});
 if(!Number.isSafeInteger(maxBytes)||maxBytes<44||maxBytes>MAX_BYTES)throw Error("INVALID_MAX_BYTES");
 let state=null,uploading=false; // single active pilot, never replace unacknowledged audio
 const server=http.createServer(async(req,res)=>{
  const url=req.url||"";
  if(access&&req.method==="POST"&&url==="/v590/grants"){
   let body="",data;
   try{
    if(Number(req.headers["content-length"])>10240)
     return response(res,413,{ok:false,code:"REQUEST_TOO_LARGE"});
    for await(const chunk of req){
     body+=chunk;
     if(body.length>10240)throw Error("REQUEST_TOO_LARGE");
    }
    data=JSON.parse(body);
    if(!data||typeof data!=="object"||Array.isArray(data))
     throw Error("INVALID_GRANT_REQUEST");
    const result=await access.issue({idToken:data.idToken,sessionId:data.sessionId});
    return response(res,201,{ok:true,...result});
   }catch(error){return response(res,error.status||400,{ok:false,
    code:error.code||"INVALID_GRANT_REQUEST"});}
  }
  if(!url.startsWith("/v589/"))return response(res,404,{ok:false,code:"NOT_FOUND"});
  const isUpload=req.method==="POST"&&url==="/v589/upload";
  let role;
  if(access){
   try{
    if(isUpload){
     await access.authorizeUpload(req.headers.authorization,req.headers["x-raw-session-id"]);
     role="client";
    }else{
     await access.authorizeStudio(req.headers.authorization,{
      ...(state?{sessionId:state.sessionId}:{})});
     role="studio";
    }
   }catch(error){
    return response(res,error.status||403,{ok:false,code:error.code||"ACCESS_DENIED"});
   }
  }else{
   role=auth(req.headers.authorization,clientToken)?"client":
     auth(req.headers.authorization,studioToken)?"studio":null;
   if(!role)return response(res,401,{ok:false,code:"UNAUTHORIZED"});
  }
  if(isUpload){
   if(role!=="client")return response(res,403,{ok:false,code:"WRONG_ROLE"});
   if(!access&&req.headers["x-raw-session-id"]!==sessionId)
    return response(res,403,{ok:false,code:"WRONG_SESSION"});
   const name=safeName(req.headers["x-raw-filename"]),sha=req.headers["x-raw-sha256"];
   const size=Number(req.headers["content-length"]);
   if(!name||!HEX.test(sha||"")||!Number.isSafeInteger(size)||size<44||size>maxBytes)
    return response(res,400,{ok:false,code:"INVALID_AUDIO_METADATA"});
   if(uploading||state&&!state.delivered&&
       (!access||state.sessionId===req.headers["x-raw-session-id"]))
    return response(res,409,{ok:false,code:"JOB_ALREADY_EXISTS"});
   uploading=true;
   // A previous delivered job or a job under an older, revoked lease
   // cannot block the next verified owner forever. Never clean an active
   // job of the same session before the studio has acknowledged it.
   if(state){
    try{await fsp.rm(state.filepath,{force:true});state=null;}
    catch{
     uploading=false;
     return response(res,503,{ok:false,code:"STALE_JOB_CLEANUP_FAILED"});
    }
   }
   const jobId=crypto.randomUUID();
   const tmp=path.join(storageDir,jobId+".partial");
   const final=path.join(storageDir,jobId+".audio");
   let received=0;const digest=crypto.createHash("sha256");
   try{
    await fsp.mkdir(storageDir,{recursive:true,mode:0o700});
    const out=fs.createWriteStream(tmp,{flags:"wx",mode:0o600});
    // Stream with backpressure; do not buffer entire track in RAM.
    const {Transform}=require("node:stream");
    const verify=new Transform({transform(chunk,_,next){
     received+=chunk.length;
     if(received>maxBytes||received>size)return next(Error("OVERSIZE_UPLOAD"));
     digest.update(chunk);next(null,chunk);
    }});
    await pipeline(req,verify,out);
    if(received!==size||digest.digest("hex")!==sha)throw Error("HASH_OR_SIZE_MISMATCH");
    // Prevent an upload started under a lease that was revoked mid-stream
    // from becoming a published job. Grants are checked at BOTH boundaries.
    if(access)await access.authorizeUpload(req.headers.authorization,req.headers["x-raw-session-id"]);
    await fsp.rename(tmp,final);
    state={jobId,sessionId:access?req.headers["x-raw-session-id"]:sessionId,
     name,sha256:sha,size,filepath:final,delivered:false};
    response(res,201,{ok:true,jobId,sha256:sha,size});
   }catch(error){
    await fsp.rm(tmp,{force:true}).catch(()=>{});
    if(!res.headersSent&&!res.destroyed)
     response(res,400,{ok:false,code:"UPLOAD_REJECTED",reason:error.message.slice(0,60)});
   }finally{uploading=false;}
   return;
  }
  if(role!=="studio")return response(res,403,{ok:false,code:"WRONG_ROLE"});
  if(req.method==="GET"&&url==="/v589/jobs")
   return response(res,200,{ok:true,job:state&&!state.delivered?
    {jobId:state.jobId,sessionId:state.sessionId,name:state.name,size:state.size,sha256:state.sha256}:null});
  const m=/^\/v589\/jobs\/([a-f0-9-]{36})\/(audio|ack)$/.exec(url);
  if(!m||!state||m[1]!==state.jobId)return response(res,404,{ok:false,code:"JOB_NOT_FOUND"});
  if(m[2]==="audio"&&req.method==="GET"&&!state.delivered){
   res.writeHead(200,{"content-type":"application/octet-stream","content-length":state.size,
    "x-raw-sha256":state.sha256,"cache-control":"no-store",
    "content-disposition":"attachment; filename=\"original-audio.bin\"",
    "x-content-type-options":"nosniff"});
   fs.createReadStream(state.filepath).on("error",()=>res.destroy()).pipe(res);
   return;
  }
  if(m[2]==="ack"&&req.method==="POST"&&!state.delivered){
   let body="";
   try{
    for await(const chunk of req){body+=chunk;
     if(body.length>1024)throw Error("BODY_TOO_LARGE");}
    const data=JSON.parse(body);
    if(data.sha256!==state.sha256||data.size!==state.size)
     return response(res,409,{ok:false,code:"ACK_MISMATCH"});
    state.delivered=true;
    return response(res,200,{ok:true,delivered:true,jobId:state.jobId});
   }catch{return response(res,400,{ok:false,code:"INVALID_ACK"});}
  }
  return response(res,404,{ok:false,code:"NOT_FOUND"});
 });
 return {server,getState:()=>state&&{...state,filepath:"[private]"}};
}
if(require.main===module){
 try{
  const {RAW_V589_CLIENT_TOKEN:clientToken,RAW_V589_STUDIO_TOKEN:studioToken,
   RAW_V589_SESSION_ID:sessionId,RAW_V589_STORAGE_DIR:storageDir}=process.env;
  const {server}=makeRelay({clientToken,studioToken,sessionId,storageDir});
  // Cannot be reached from WAN directly: HTTPS proxy MUST terminate TLS.
  server.listen(7089,"127.0.0.1",()=>console.log("RAW V589 relay: 127.0.0.1:7089 (HTTPS proxy required)"));
 }catch(e){console.error("RAW_V589_CONFIG_ERROR:",e.message);process.exitCode=1;}
}
module.exports={makeRelay,auth,safeName,MAX_BYTES};
