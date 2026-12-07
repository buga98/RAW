/* RAW V597 Windows Studio: exact normalized vendor param receipt.
 * Safe receiver proves transport, not VST3 application or USB hardware write.
 */
"use strict";
const {setTimeout:pause}=require("node:timers/promises");
const {validate}=require("./raw-v597-vst3-contract.cjs");
async function json(url,options={},timeout=25000){
 const response=await fetch(url,{...options,signal:AbortSignal.timeout(timeout)});
 return {status:response.status,data:await response.json()};
}
async function runOnce({relayUrl,studioToken},fetcher=json,{onReceive=console.log}={}){
 const auth={authorization:"Bearer "+studioToken};
 const next=await fetcher(relayUrl+"/v592/v597/studio/next",{headers:auth},22000);
 if(next.status!==200)throw Error("V597_POLL_"+next.status);
 const job=next.data.job;if(!job)return false;
 const cmd=validate(job.command);if(!cmd)throw Error("V597_INVALID_VENDOR_JOB");
 onReceive("RAW_V597_STUDIO_RECEIVED",new Date().toISOString(),
  "vendorParamID="+cmd.id,"normalized="+cmd.normalized,"seq="+cmd.seq);
 const body={ok:true,received:true,verified:false,source:cmd.source,
  id:cmd.id,normalized:cmd.normalized,seq:cmd.seq,code:"STUDIO_RECEIVED_NOT_APPLIED"};
 const reply=await fetcher(relayUrl+"/v592/v597/studio/reply",{method:"POST",
  headers:{...auth,"content-type":"application/json"},
  body:JSON.stringify({id:job.id,status:202,body})},20000);
 if(reply.status!==200)throw Error("V597_REPLY_"+reply.status);
 return true;
}
async function main(){
 const relayUrl=process.env.RAW_V591_RELAY_URL?.replace(/\/$/,"");
 const studioToken=process.env.RAW_V591_STUDIO_TOKEN;
 if(!relayUrl?.startsWith("https://")||!/^[A-Za-z0-9_-]{40,256}$/.test(studioToken||""))
  throw Error("V597_PRIVATE_STUDIO_TOKEN_REQUIRED");
 console.log("RAW V597 UNIVERSAL VST3 RECEIVER — exact ParamID and normalized data; hardware NOT applied.");
 for(;;){try{await runOnce({relayUrl,studioToken});}
 catch(e){console.error("V597_POLL",e.message);await pause(1500);}}
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={runOnce};
