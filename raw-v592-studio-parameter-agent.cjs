/* RAW V592 Windows loopback parameter agent. Fails CLOSED when no verified VST3 adapter exists.
 * Vendor UI may stay open; this DOES NOT click, capture or manipulate its window.
 */
"use strict";
const http=require("node:http");
const crypto=require("node:crypto");
const {validate}=require("./raw-v592-parameter-contract.cjs");
function same(a,b){
 if(typeof a!=="string"||typeof b!=="string")return false;
 const x=Buffer.from(a),y=Buffer.from(b);
 return x.length===y.length&&crypto.timingSafeEqual(x,y);
}
function makeAgent({token,apply}={}){
 if(typeof token!=="string"||!/^[A-Za-z0-9_-]{32,256}$/.test(token))throw Error("LOCAL_PRIVATE_TOKEN_REQUIRED");
 if(typeof apply!=="function")throw Error("VERIFIED_ADAPTER_REQUIRED");
 const confirmed=new Map();let busy=Promise.resolve();
 function send(res,status,result){
  res.writeHead(status,{"content-type":"application/json","cache-control":"no-store","x-content-type-options":"nosniff"});
  res.end(JSON.stringify(result));
 }
 const server=http.createServer(async(req,res)=>{
  if(!["127.0.0.1","::1","::ffff:127.0.0.1"].includes(req.socket.remoteAddress))
   return send(res,403,{ok:false,code:"LOCAL_ONLY"});
  if(!req.headers.authorization?.startsWith("Bearer ")||!same(req.headers.authorization.slice(7),token))
   return send(res,401,{ok:false,code:"UNAUTHORIZED"});
  if(req.method==="GET"&&req.url==="/v592/state"){
   return send(res,200,{ok:true,hardwareVerified:false,confirmed:Object.fromEntries(confirmed)});
  }
  if(req.method!=="POST"||req.url!=="/v592/parameter")
   return send(res,404,{ok:false,code:"NOT_FOUND"});
  let size=0,raw="";
  try{
   for await(const part of req){size+=part.length;if(size>512)return send(res,413,{ok:false,code:"TOO_LARGE"});raw+=part;}
  }catch{return send(res,400,{ok:false,code:"BAD_REQUEST"});}
  let command;
  try{command=validate(JSON.parse(raw));}catch{}
  if(!command)return send(res,400,{ok:false,code:"INVALID_PARAMETER"});
  // Queue one command at a time: do not parallel-write to a physical device.
  const task=busy.then(async()=>{
   try{
    const result=await apply(command);
    // Manufacturer or host readback must explicitly prove the change.
    if(!result||result.verified!==true||result.parameter!==command.parameter||
       result.value!==command.value)
     return {status:503,body:{ok:false,code:"VST3_READBACK_NOT_VERIFIED",seq:command.seq}};
    confirmed.set(command.parameter,result.value);
    return {status:200,body:{ok:true,verified:true,deviceId:command.deviceId,
      parameter:command.parameter,value:result.value,seq:command.seq}};
   }catch(e){return {status:503,body:{ok:false,code:"VST3_ADAPTER_UNAVAILABLE",seq:command.seq}};}
  });
  busy=task.then(()=>{},()=>{});
  const result=await task;send(res,result.status,result.body);
 });
 return server;
}
if(require.main===module){
 const adapter=require("./raw-v592-vst3-parameter-adapter.cjs");
 const server=makeAgent({token:process.env.RAW_V567_TOKEN,apply:adapter.apply});
 server.listen(7122,"127.0.0.1",()=>console.log("RAW V592 PARAMETER agent localhost:7122 — VST3 hardware write disabled until verified adapter exists"));
}
module.exports={makeAgent};
