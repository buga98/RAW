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
async function runOnce({relayUrl,studioToken},fetcher=json,{onReceive=console.log,apply=null}={}){
 const auth={authorization:"Bearer "+studioToken};
 const next=await fetcher(relayUrl+"/v592/v597/studio/next",{headers:auth},22000);
 if(next.status!==200)throw Error("V597_POLL_"+next.status);
 const job=next.data.job;if(!job)return false;
 const cmd=validate(job.command);if(!cmd)throw Error("V597_INVALID_VENDOR_JOB");
 onReceive("RAW_V597_STUDIO_RECEIVED",new Date().toISOString(),
  "vendorParamID="+cmd.id,"normalized="+cmd.normalized,"seq="+cmd.seq);
 const applied=typeof apply==="function"?await apply(cmd):null;
 if(applied)onReceive("RAW_V598_STUDIO_APPLY",new Date().toISOString(),
  "vendorParamID="+cmd.id,"requested="+cmd.normalized,
  "readback="+(applied.readbackNormalized??"NONE"),
  "display="+(applied.vendorDisplay??"UNKNOWN"),
  "matches="+(applied.matchesRequested===true),
  "code="+applied.code,"USB_NOT_VERIFIED");
 const body={ok:applied?applied.ok:true,received:true,verified:false,
  pluginApplied:applied?.ok===true,
  pluginReadbackNormalized:typeof applied?.readbackNormalized==="number"?applied.readbackNormalized:null,
  pluginVendorDisplay:typeof applied?.vendorDisplay==="string"?applied.vendorDisplay:null,
  pluginMatchesRequested:applied?.ok?applied.matchesRequested:false,source:cmd.source,
  id:cmd.id,normalized:cmd.normalized,seq:cmd.seq,code:applied?.code||"STUDIO_RECEIVED_NOT_APPLIED"};
 const reply=await fetcher(relayUrl+"/v592/v597/studio/reply",{method:"POST",
  headers:{...auth,"content-type":"application/json"},
  body:JSON.stringify({id:job.id,status:applied?(applied.ok?200:503):202,body})},20000);
 if(reply.status!==200)throw Error("V597_REPLY_"+reply.status);
 return true;
}
async function main(){
 const relayUrl=process.env.RAW_V591_RELAY_URL?.replace(/\/$/,"");
 const studioToken=process.env.RAW_V591_STUDIO_TOKEN;
 if(!relayUrl?.startsWith("https://")||!/^[A-Za-z0-9_-]{40,256}$/.test(studioToken||""))
  throw Error("V597_PRIVATE_STUDIO_TOKEN_REQUIRED");
 const studioHost=process.env.RAW_V597_STUDIO_APPLY==="1"
  ?require("./raw-v597-studio-plugin-host.cjs").createStudioHost():null;
 console.log(studioHost
  ?"RAW V597 STUDIO: native original Bettermaker VST3 write enabled; USB hardware NOT VERIFIED."
  :"RAW V597 STUDIO: receipt-only mode; use RAW_V597_STUDIO_APPLY=1 to enable native VST3 setter.");
 if(studioHost){const started=await studioHost.start();if(!started.ok)throw Error(started.code);}
 process.once("SIGINT",()=>{studioHost?.stop();process.exit(0);});
 for(;;){try{await runOnce({relayUrl,studioToken},json,{apply:studioHost?(cmd)=>studioHost.apply(cmd):null});}
 catch(e){console.error("V597_POLL",e.message);await pause(1500);}}
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={runOnce};
