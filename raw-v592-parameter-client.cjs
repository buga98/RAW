/* RAW V592 data-only client: local GUI renders immediately; transport sends small JSON commands.
 * V591 relay still requires a V592-aware server and outbound bridge. No screenshots.
 */
"use strict";
const {validate}=require("./raw-v592-parameter-contract.cjs");
function createClient({relayUrl,clientToken,fetcher=fetch}={}){
 if(typeof relayUrl!=="string"||!relayUrl.startsWith("https://")||
    typeof clientToken!=="string"||!/^[A-Za-z0-9_-]{40,256}$/.test(clientToken))
  throw Error("V592_HTTPS_AND_CLIENT_TOKEN_REQUIRED");
 const base=relayUrl.replace(/\/$/,"");
 return async function change(input){
  const c=validate(input);
  if(!c)return {ok:false,code:"INVALID_PARAMETER"};
  try{
   const response=await fetcher(base+"/v591/client/request",{
    method:"POST",headers:{authorization:"Bearer "+clientToken,"content-type":"application/json"},
    body:JSON.stringify({method:"POST",path:"/v592/parameter",payload:c}),
    signal:AbortSignal.timeout(18000)
   });
   const result=await response.json();
   if(!response.ok||result.ok!==true||result.verified!==true||
      result.seq!==c.seq||result.parameter!==c.parameter||result.value!==c.value)
    return {ok:false,code:result.code||result.error||"STUDIO_NOT_VERIFIED",seq:c.seq};
   return {ok:true,verified:true,seq:c.seq,parameter:c.parameter,value:c.value};
  }catch{return {ok:false,code:"STUDIO_UNREACHABLE",seq:c.seq};}
 };
}
module.exports={createClient};
