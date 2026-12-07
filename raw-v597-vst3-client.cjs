/* RAW V597 exact vendor VST3 client transport. No unit conversions. */
"use strict";
const {validate}=require("./raw-v597-vst3-contract.cjs");
function createClient({relayUrl,clientToken,fetcher=fetch}={}){
 if(typeof relayUrl!=="string"||!relayUrl.startsWith("https://")||
    typeof clientToken!=="string"||!/^[A-Za-z0-9_-]{40,256}$/.test(clientToken))
  throw Error("V597_HTTPS_AND_CLIENT_TOKEN_REQUIRED");
 const base=relayUrl.replace(/\/$/,"");
 return async input=>{
  const cmd=validate(input);
  if(!cmd)return {ok:false,code:"INVALID_VST3_PARAMETER"};
  try{
   const response=await fetcher(base+"/v592/v597/client/command",{
    method:"POST",headers:{authorization:"Bearer "+clientToken,"content-type":"application/json"},
    body:JSON.stringify(cmd),signal:AbortSignal.timeout(28000)
   });
   const r=await response.json();
   if(!response.ok||r.ok!==true||r.received!==true||
     r.id!==cmd.id||r.normalized!==cmd.normalized||r.seq!==cmd.seq)
    return {ok:false,code:r.code||"STUDIO_NOT_RECEIVED",
      received:r.received===true,pluginApplied:r.pluginApplied===true,
      pluginReadbackNormalized:typeof r.pluginReadbackNormalized==="number"?r.pluginReadbackNormalized:null,
      pluginVendorDisplay:typeof r.pluginVendorDisplay==="string"?r.pluginVendorDisplay:null,
      pluginMatchesRequested:r.pluginMatchesRequested===true,id:cmd.id,normalized:cmd.normalized,seq:cmd.seq};
   return {ok:true,received:true,verified:r.verified===true,pluginApplied:r.pluginApplied===true,
     pluginReadbackNormalized:typeof r.pluginReadbackNormalized==="number"?r.pluginReadbackNormalized:null,
     pluginMatchesRequested:r.pluginMatchesRequested===true,
     pluginVendorDisplay:typeof r.pluginVendorDisplay==="string"?r.pluginVendorDisplay:null,
     code:r.code,id:cmd.id,
     normalized:cmd.normalized,seq:cmd.seq};
  }catch{return {ok:false,code:"STUDIO_UNREACHABLE"};}
 };
}
module.exports={createClient};
