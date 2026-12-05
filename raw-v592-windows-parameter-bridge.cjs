/* V592 variation of studio bridge: parameters only, no screenshots/pointer commands.
 * Connects to existing V591 authenticated relay and forwards to local parameter agent.
 * Run INSTEAD of V591 poller, never concurrently with it.
 */
"use strict";
const {setTimeout:pause}=require("node:timers/promises");
const {validate}=require("./raw-v592-parameter-contract.cjs");
async function json(url,options={},ms=25000){
 const response=await fetch(url,{...options,signal:AbortSignal.timeout(ms)});
 return {status:response.status,data:await response.json()};
}
async function runOnce({relayUrl,studioToken,localToken},fetcher=json){
 const auth={authorization:"Bearer "+studioToken};
 const next=await fetcher(relayUrl+"/v591/studio/next",{headers:auth},22000);
 if(next.status!==200)throw Error("V592_POLL_"+next.status);
 const job=next.data.job;if(!job)return false;
 let status=400,body={ok:false,code:"PARAMETER_ONLY_BRIDGE"};
 const command=job.method==="POST"&&job.path==="/v592/parameter"?validate(job.payload):null;
 if(command){
  try{
   const r=await fetcher("http://127.0.0.1:7122/v592/parameter",{
    method:"POST",headers:{authorization:"Bearer "+localToken,"content-type":"application/json"},
    body:JSON.stringify(command)
   },15000);
   status=r.status;body=r.data;
  }catch{status=503;body={ok:false,code:"V592_STUDIO_AGENT_UNAVAILABLE"};}
 }
 const reply=await fetcher(relayUrl+"/v591/studio/reply",{method:"POST",
  headers:{...auth,"content-type":"application/json"},
  body:JSON.stringify({id:job.id,status,body})},20000);
 if(reply.status!==200)throw Error("V592_REPLY_"+reply.status);
 return true;
}
async function main(){
 const relayUrl=process.env.RAW_V591_RELAY_URL?.replace(/\/$/,"");
 const studioToken=process.env.RAW_V591_STUDIO_TOKEN,localToken=process.env.RAW_V567_TOKEN;
 if(!relayUrl?.startsWith("https://")||!studioToken||studioToken.length<40||!localToken||localToken.length<32)
  throw Error("V592_PRIVATE_RELAY_CONFIGURATION_REQUIRED");
 console.log("RAW V592 PARAMETER-ONLY Windows bridge; V591 screenshot bridge must be stopped before activating.");
 for(;;){try{await runOnce({relayUrl,studioToken,localToken});}
 catch(e){console.error("V592_PARAMETER_POLL",e.message);await pause(1500);}}
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={runOnce};
