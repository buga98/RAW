/* RAW V592 Windows Studio RECEIVER: data-only, separate from V591.
 * Outbound HTTPS poll, prints exact allowed parameter changes. No screens, mouse, VST3 writes.
 * Reply RECEIVED != verified physical hardware readback.
 */
"use strict";
const {setTimeout:pause}=require("node:timers/promises");
const {validate}=require("./raw-v592-parameter-contract.cjs");
async function json(url,options={},ms=25000){
 const response=await fetch(url,{...options,signal:AbortSignal.timeout(ms)});
 return {status:response.status,data:await response.json()};
}
async function runOnce({relayUrl,studioToken},fetcher=json,{onReceive=console.log}={}){
 const auth={authorization:"Bearer "+studioToken};
 const next=await fetcher(relayUrl+"/v592/studio/next",{headers:auth},22000);
 if(next.status!==200)throw Error("V592_POLL_"+next.status);
 const job=next.data.job;if(!job)return false;
 const cmd=validate(job.command);
 if(!cmd)throw Error("V592_UNEXPECTED_JOB");
 // Prove the number has reached the Windows computer, without claiming physical control.
 const stamp=new Date().toISOString();
 onReceive("RAW_V592_RECEIVED",stamp,cmd.deviceId,cmd.parameter,cmd.value,"seq="+cmd.seq);
 const body={ok:true,received:true,verified:false,deviceId:cmd.deviceId,
  parameter:cmd.parameter,value:cmd.value,seq:cmd.seq,code:"STUDIO_RECEIVED_VST3_PENDING"};
 const reply=await fetcher(relayUrl+"/v592/studio/reply",{method:"POST",
  headers:{...auth,"content-type":"application/json"},
  body:JSON.stringify({id:job.id,status:202,body})},20000);
 if(reply.status!==200)throw Error("V592_REPLY_"+reply.status);
 return true;
}
async function main(){
 const relayUrl=process.env.RAW_V591_RELAY_URL?.replace(/\/$/,"");
 const studioToken=process.env.RAW_V591_STUDIO_TOKEN;
 if(!relayUrl?.startsWith("https://")||!/^[A-Za-z0-9_-]{40,256}$/.test(studioToken||""))
  throw Error("V592_PRIVATE_STUDIO_TOKEN_REQUIRED");
 console.log("RAW V592 PARAMETER RECEIVER — outbound HTTPS, no screen, no mouse, no hardware writes.");
 console.log("Watch RAW_V592_RECEIVED messages when the remote user moves EQ1 Gain/Freq/Q.");
 for(;;){try{await runOnce({relayUrl,studioToken});}
 catch(e){console.error("V592_PARAMETER_POLL",e.message);await pause(1500);}}
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={runOnce};
