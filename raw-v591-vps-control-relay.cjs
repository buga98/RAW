/* RAW V5.91 PRIVATE PILOT. Standalone VPS relay for the already-working
 * RAW V567 native editor /status /frame /pointer /inventory contract.
 * No Firebase, no hardware changes, no public listener, no production auth.
 * One client + one studio; HTTPS reverse proxy REQUIRED.
 */
"use strict";
const http=require("node:http");
const crypto=require("node:crypto");
const {URL}=require("node:url");
const PORT=Number(process.env.RAW_V591_PORT||7110);
const MAX_REQUEST=2048,MAX_REPLY=16*1024*1024,WAIT_MS=25000;
function validSecret(x){return typeof x==="string"&&x.length>=40&&x.length<=256&&/^[A-Za-z0-9_-]+$/.test(x);}
function matches(header,secret){
 if(!validSecret(secret)||typeof header!=="string"||!header.startsWith("Bearer "))return false;
 const a=Buffer.from(header.slice(7)),b=Buffer.from(secret);
 return a.length===b.length&&crypto.timingSafeEqual(a,b);
}
function createRelay({clientToken,studioToken,timeoutMs=WAIT_MS}={}){
 if(!validSecret(clientToken)||!validSecret(studioToken)||clientToken===studioToken)throw Error("DISTINCT_LONG_RANDOM_TOKENS_REQUIRED");
 let pending=null,waitingStudio=null;
 function reply(res,code,body){
  if(res.destroyed||res.writableEnded)return;
  res.writeHead(code,{"content-type":"application/json","cache-control":"no-store","x-content-type-options":"nosniff"});
  res.end(JSON.stringify(body));
 }
 async function read(req,limit){
  const blocks=[];let n=0;
  for await(const b of req){n+=b.length;if(n>limit)throw Error("TOO_LARGE");blocks.push(b);}
  return JSON.parse(Buffer.concat(blocks).toString("utf8"));
 }
 const server=http.createServer(async(req,res)=>{
  let url;
  try{url=new URL(req.url,"http://127.0.0.1");}catch{return reply(res,400,{error:"BAD_URL"});}
  const client=url.pathname==="/v591/client/request";
  const studioNext=url.pathname==="/v591/studio/next";
  const studioReply=url.pathname==="/v591/studio/reply";
  if(![client,studioNext,studioReply].some(Boolean))return reply(res,404,{error:"NOT_FOUND"});
  if(!matches(req.headers.authorization,client?clientToken:studioToken))
    return reply(res,401,{error:"UNAUTHORIZED"});
  if(client){
   if(req.method!=="POST")return reply(res,405,{error:"METHOD"});
   if(pending)return reply(res,409,{error:"STUDIO_BUSY"});
   let body;
   try{body=await read(req,MAX_REQUEST);}catch{return reply(res,400,{error:"BAD_REQUEST"});}
   const {method,path,payload}=body||{};
   if(!((method==="GET"&&["/status","/inventory","/frame"].includes(path))||
     (method==="POST"&&path==="/pointer"&&payload&&["down","move","up"].includes(payload.action)&&
       Number.isFinite(payload.x)&&Number.isFinite(payload.y)&&payload.x>=0&&payload.x<=1&&payload.y>=0&&payload.y<=1)||
     (method==="POST"&&path==="/v592/parameter"&&require("./raw-v592-parameter-contract.cjs").validate(payload))))
    return reply(res,400,{error:"UNSUPPORTED_STUDIO_ACTION"});
   const parameter=path==="/v592/parameter";
   const job={id:crypto.randomUUID(),method,path,...(method==="POST"?{payload:parameter?require("./raw-v592-parameter-contract.cjs").validate(payload):{action:payload.action,x:payload.x,y:payload.y}}:{})};
   const timer=setTimeout(()=>{if(pending?.job.id===job.id){pending=null;reply(res,504,{error:"STUDIO_TIMEOUT"});}},timeoutMs);
   pending={job,res,timer};
   if(waitingStudio){const w=waitingStudio;waitingStudio=null;clearTimeout(w.timer);reply(w.res,200,{job});}
   res.on("close",()=>{if(res.writableEnded||pending?.job.id!==job.id)return;clearTimeout(timer);pending=null;});
   return;
  }
  if(studioNext){
   if(req.method!=="GET")return reply(res,405,{error:"METHOD"});
   if(waitingStudio)return reply(res,409,{error:"STUDIO_POLL_ALREADY_ACTIVE"});
   if(pending)return reply(res,200,{job:pending.job});
   const timer=setTimeout(()=>{if(waitingStudio?.res===res){waitingStudio=null;reply(res,200,{job:null});}},Math.min(timeoutMs,18000));
   waitingStudio={res,timer};
   res.on("close",()=>{if(waitingStudio?.res===res){clearTimeout(timer);waitingStudio=null;}});
   return;
  }
  if(req.method!=="POST")return reply(res,405,{error:"METHOD"});
  let body;
  try{body=await read(req,MAX_REPLY);}catch{return reply(res,400,{error:"BAD_REPLY"});}
  if(!pending||body?.id!==pending.job.id)return reply(res,409,{error:"UNKNOWN_JOB"});
  if(typeof body.status!=="number"||body.status<100||body.status>599||
     !body.body||typeof body.body!=="object"||Array.isArray(body.body))
   return reply(res,400,{error:"INVALID_REPLY"});
  const p=pending;pending=null;clearTimeout(p.timer);
  reply(p.res,body.status,body.body);
  reply(res,200,{ok:true});
 });
 server.on("close",()=>{if(pending){clearTimeout(pending.timer);reply(pending.res,503,{error:"SHUTDOWN"});pending=null;}if(waitingStudio){clearTimeout(waitingStudio.timer);reply(waitingStudio.res,503,{error:"SHUTDOWN"});waitingStudio=null;}});
 return server;
}
if(require.main===module){
 try{
  const server=createRelay({clientToken:process.env.RAW_V591_CLIENT_TOKEN,studioToken:process.env.RAW_V591_STUDIO_TOKEN});
  server.listen(PORT,"127.0.0.1",()=>console.log("RAW V591 PILOT relay on 127.0.0.1:"+PORT+" (HTTPS proxy required; NOT production)"));
 }catch(e){console.error("RAW_V591_START_FAILED",e.message);process.exitCode=1;}
}
module.exports={createRelay,matches,validSecret};
