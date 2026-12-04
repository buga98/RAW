/* RAW V5.87 — UNMOUNTED authenticated studio-master download handler.
 * Must sit behind a TLS reverse proxy and verified Firebase ID-token adapter.
 * No HTTP listener, public URL, raw filesystem path, or client chosen filename.
 */
"use strict";
const {pipeline}=require("node:stream/promises");
function reply(res,status,code){
 res.writeHead(status,{"Content-Type":"application/json","Cache-Control":"no-store",
  "X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"});
 res.end(JSON.stringify({ok:false,code}));
}
function createMasterDownloadHandler({registry,verifyIdentity}={}){
 if(!registry||typeof registry.claim!=="function"||typeof verifyIdentity!=="function")
  throw new Error("DELIVERY_DEPENDENCIES_REQUIRED");
 return async(req,res)=>{
  res.setHeader("Cache-Control","no-store");
  res.setHeader("X-Content-Type-Options","nosniff");
  const url=typeof req.url==="string"?req.url:"";
  const match=/^\/api\/v587\/masters\/([a-zA-Z0-9_-]{12,80})$/.exec(url);
  if(req.method!=="GET"||!match){reply(res,404,"NOT_FOUND");return;}
  const token=req.headers["x-raw-download-ticket"];
  if(typeof token!=="string"||token.length<30||token.length>256){
   reply(res,401,"DOWNLOAD_TICKET_REQUIRED");return;
  }
  let actor;
  try{
   actor=await verifyIdentity(req.headers.authorization);
  }catch{reply(res,401,"UNAUTHORIZED");return;}
  if(!actor||typeof actor.uid!=="string"){
   reply(res,401,"UNAUTHORIZED");return;
  }
  try{
   const delivery=await registry.claim({ticket:token,ownerUid:actor.uid,sessionId:match[1]});
   const m=delivery.manifest;
   res.writeHead(200,{
    "Content-Type":"audio/wav",
    "Content-Length":m.bytes,
    "Content-Disposition":'attachment; filename="'+m.filename+'"',
    "Cache-Control":"no-store",
    "X-Content-Type-Options":"nosniff",
    "X-RAW-SHA256":m.sha256,
    "X-RAW-Analog-Verified":"true"
   });
   await pipeline(delivery.stream(),res);
  }catch(e){
   if(res.headersSent){res.destroy();return;}
   const code=typeof e?.code==="string"?e.code:"DOWNLOAD_UNAVAILABLE";
   reply(res,/OWNER_MISMATCH/.test(code)?403:404,"MASTER_NOT_AVAILABLE");
  }
 };
}
module.exports={createMasterDownloadHandler};
