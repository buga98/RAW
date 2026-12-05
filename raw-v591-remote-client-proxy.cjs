/* RAW V5.91 PRIVATE PILOT: run on REMOTE Mac/Windows alongside the RAW UI.
 * Supplies the SAME localhost:7099 /status /frame /pointer /inventory
 * contract that RAW V567/V572 already consumes. Studio stays outbound-only.
 * Opt-in only. Do not start if local V567 is also using port 7099.
 */
"use strict";
const http=require("node:http");
const crypto=require("node:crypto");
const ALLOWED=new Set(["/status","/inventory","/frame","/pointer"]);
function eq(a,b){if(typeof a!=="string"||typeof b!=="string")return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&crypto.timingSafeEqual(x,y);}
function createClientProxy({relayUrl,clientToken,localToken,fetcher=fetch}={}){
 if(typeof relayUrl!=="string"||!relayUrl.startsWith("https://")||new URL(relayUrl).username||new URL(relayUrl).password||
  typeof clientToken!=="string"||clientToken.length<40||typeof localToken!=="string"||localToken.length<32)
  throw Error("HTTPS_RELAY_AND_TOKENS_REQUIRED");
 const relay=relayUrl.replace(/\/$/,"");
 return http.createServer(async(req,res)=>{
  function send(status,data){
   if(res.writableEnded||res.destroyed)return;
   res.writeHead(status,{"content-type":"application/json","cache-control":"no-store","x-content-type-options":"nosniff"});
   res.end(JSON.stringify(data));
  }
  if(!["127.0.0.1","::1","::ffff:127.0.0.1"].includes(req.socket.remoteAddress))
   return send(403,{ok:false,code:"LOCAL_ONLY"});
  const authorization=req.headers.authorization;
  if(!authorization?.startsWith("Bearer ")||!eq(authorization.slice(7),localToken))
   return send(401,{ok:false,code:"UNAUTHORIZED"});
  const path=req.url;
  if(!ALLOWED.has(path)||(req.method==="POST")!==(path==="/pointer"))
   return send(404,{ok:false,code:"UNSUPPORTED"});
  let payload;
  if(path==="/pointer"){
   let body="";for await(const chunk of req){body+=chunk;if(body.length>1024)return send(413,{ok:false,code:"TOO_LARGE"});}
   try{payload=JSON.parse(body);}catch{return send(400,{ok:false,code:"BAD_JSON"});}
  }
  try{
   const response=await fetcher(relay+"/v591/client/request",{
    method:"POST",headers:{authorization:"Bearer "+clientToken,"content-type":"application/json"},
    body:JSON.stringify({method:req.method,path,...(payload?{payload}:{})}),
    signal:AbortSignal.timeout(32000)
   });
   const text=await response.text();
   if(text.length>16*1024*1024)return send(502,{ok:false,code:"RESPONSE_TOO_LARGE"});
   const data=JSON.parse(text);
   send(response.status,data);
  }catch{return send(503,{ok:false,code:"RELAY_UNAVAILABLE"});}
 });
}
if(require.main===module){
 try{
  const server=createClientProxy({relayUrl:process.env.RAW_V591_RELAY_URL,
    clientToken:process.env.RAW_V591_CLIENT_TOKEN,localToken:process.env.RAW_V567_TOKEN});
  server.listen(7099,"127.0.0.1",()=>console.log("RAW V591 remote RAW client proxy listening on 127.0.0.1:7099 (PILOT)"));
 }catch(e){console.error("RAW_V591_CLIENT_FAILED",e.message);process.exitCode=1;}
}
module.exports={createClientProxy};
