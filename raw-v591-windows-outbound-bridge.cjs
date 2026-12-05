/* RAW V5.91 PRIVATE PILOT: studio initiates outbound HTTPS only.
 * Bridges a VPS-authenticated job to the EXISTING Windows-local V567 server.
 * Never exposes Windows port 7099; never handles the vendor VST3 directly.
 */
"use strict";
const {setTimeout:pause}=require("node:timers/promises");
const STUDIO="http://127.0.0.1:7099";
function config(env=process.env){
 const url=env.RAW_V591_RELAY_URL,token=env.RAW_V591_STUDIO_TOKEN,local=env.RAW_V567_TOKEN;
 if(!url||!/^https:\/\//.test(url)||new URL(url).username||new URL(url).password||
    !token||token.length<40||!local||local.length<32)throw Error("V591_HTTPS_URL_AND_PRIVATE_TOKENS_REQUIRED");
 return {url:url.replace(/\/$/,""),token,local};
}
async function request(url,options={},timeout=30000){
 const response=await fetch(url,{...options,signal:AbortSignal.timeout(timeout)});
 const text=await response.text();
 if(text.length>16*1024*1024)throw Error("REPLY_TOO_LARGE");
 let data;try{data=JSON.parse(text);}catch{throw Error("INVALID_RESPONSE");}
 return {status:response.status,data};
}
async function runOnce(c,{fetcher=request}={}){
 const next=await fetcher(c.url+"/v591/studio/next",{headers:{authorization:"Bearer "+c.token}},22000);
 if(next.status!==200)throw Error("POLL_FAILED_"+next.status);
 const job=next.data.job;if(!job)return false;
 let status=503,body={ok:false,code:"LOCAL_STUDIO_UNAVAILABLE"};
 try{
  const path=job.path;
  if(!((job.method==="GET"&&["/status","/inventory","/frame"].includes(path))||
        (job.method==="POST"&&path==="/pointer")))throw Error("INVALID_STUDIO_COMMAND");
  const result=await fetcher(STUDIO+path,{method:job.method,headers:{
   authorization:"Bearer "+c.local,...(job.method==="POST"?{"content-type":"application/json"}:{})
  },...(job.method==="POST"?{body:JSON.stringify(job.payload)}:{})},18000);
  status=result.status;body=result.data;
 }catch(error){body={ok:false,code:"LOCAL_STUDIO_ERROR",detail:String(error.message).slice(0,100)};}
 const ack=await fetcher(c.url+"/v591/studio/reply",{method:"POST",
  headers:{authorization:"Bearer "+c.token,"content-type":"application/json"},
  body:JSON.stringify({id:job.id,status,body})},20000);
 if(ack.status!==200)throw Error("REPLY_FAILED_"+ack.status);
 return true;
}
async function main(){
 const c=config();
 console.log("RAW V591 studio outbound bridge started. LOCAL V567 must already be running.");
 for(;;){try{await runOnce(c);}catch(e){console.error("RAW_V591_POLL:",e.message);await pause(1500);}}
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={config,runOnce};
