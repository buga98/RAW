/* RAW V5.92 PRIVATE DATA-ONLY RELAY, parallel to live V591 image test.
 * Binds 127.0.0.1:7120; nginx must route /v592/ here. Only numeric allowlisted EQ1 data.
 */
"use strict";
const http=require("node:http"),crypto=require("node:crypto");
const {validate}=require("./raw-v592-parameter-contract.cjs");
function secureEq(header,token){
 if(typeof header!=="string"||!header.startsWith("Bearer ")")return false;
 const a=Buffer.from(header.slice(7)),b=Buffer.from(token);
 return a.length===b.length&&crypto.timingSafeEqual(a,b);
}
function createRelay({clientToken,studioToken,timeoutMs=25000}={}){
 const valid=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{40,256}$/.test(x);
 if(!valid(clientToken)||!valid(studioToken)||clientToken===studioToken)throw Error("V592_DISTINCT_TOKENS_REQUIRED");
 let pending=null,waiting=null;
 function send(res,status,obj){
  if(res.destroyed||res.writableEnded)return;
  res.writeHead(status,{"content-type":"application/json","cache-control":"no-store","x-content-type-options":"nosniff"});
  res.end(JSON.stringify(obj));
 }
 async function body(req,limit){
  let raw="",n=0;
  for await(const part of req){n+=part.length;if(n>limit)throw Error("PAYLOAD_TOO_LARGE");raw+=part;}
  return JSON.parse(raw);
 }
 const server=http.createServer(async(req,res)=>{
  const client=req.url==="/v592/client/command",next=req.url==="/v592/studio/next",reply=req.url==="/v592/studio/reply";
  if(!client&&!next&&!reply)return send(res,404,{ok:false,code:"NOT_FOUND"});
  if(!secureEq(req.headers.authorization,client?clientToken:studioToken))
   return send(res,401,{ok:false,code:"UNAUTHORIZED"});
  if(client){
   if(req.method!=="POST")return send(res,405,{ok:false,code:"METHOD"});
   if(pending)return send(res,409,{ok:false,code:"STUDIO_BUSY"});
   let cmd;
   try{cmd=validate(await body(req,1024));}catch{}
   if(!cmd)return send(res,400,{ok:false,code:"INVALID_PARAMETER"});
   const job={id:crypto.randomUUID(),command:cmd};
   const timer=setTimeout(()=>{if(pending?.job.id===job.id){pending=null;send(res,504,{ok:false,code:"STUDIO_TIMEOUT"});}},timeoutMs);
   pending={job,res,timer};
   res.on("close",()=>{if(res.writableEnded||pending?.job.id!==job.id)return;clearTimeout(timer);pending=null;});
   if(waiting){const w=waiting;waiting=null;clearTimeout(w.timer);send(w.res,200,{job});}
   return;
  }
  if(next){
   if(req.method!=="GET")return send(res,405,{ok:false,code:"METHOD"});
   if(waiting)return send(res,409,{ok:false,code:"POLL_ACTIVE"});
   if(pending)return send(res,200,{job:pending.job});
   const timer=setTimeout(()=>{if(waiting?.res===res){waiting=null;send(res,200,{job:null});}},18000);
   waiting={res,timer};
   res.on("close",()=>{if(waiting?.res===res){clearTimeout(timer);waiting=null;}});
   return;
  }
  if(req.method!=="POST")return send(res,405,{ok:false,code:"METHOD"});
  let result;try{result=await body(req,2048);}catch{return send(res,400,{ok:false,code:"BAD_REPLY"});}
  if(!pending||result?.id!==pending.job.id)return send(res,409,{ok:false,code:"UNKNOWN_JOB"});
  const cmd=pending.job.command;
  const r=result?.body;
  if(![200,202,503].includes(result?.status)||!r||typeof r!=="object"||
     r.seq!==cmd.seq||r.parameter!==cmd.parameter||r.value!==cmd.value||
     r.deviceId!==cmd.deviceId)
   return send(res,400,{ok:false,code:"MISMATCHED_REPLY"});
  const p=pending;pending=null;clearTimeout(p.timer);
  send(p.res,result.status,r);
  send(res,200,{ok:true});
 });
 server.on("close",()=>{
  if(pending){clearTimeout(pending.timer);send(pending.res,503,{ok:false,code:"SHUTDOWN"});pending=null;}
  if(waiting){clearTimeout(waiting.timer);send(waiting.res,503,{ok:false,code:"SHUTDOWN"});waiting=null;}
 });
 return server;
}
if(require.main===module){
 try{const server=createRelay({clientToken:process.env.RAW_V591_CLIENT_TOKEN,studioToken:process.env.RAW_V591_STUDIO_TOKEN});
 server.listen(7120,"127.0.0.1",()=>console.log("RAW V592 PARAMETER ONLY relay on 127.0.0.1:7120"));}
 catch(e){console.error(e.message);process.exitCode=1;}
}
module.exports={createRelay};
