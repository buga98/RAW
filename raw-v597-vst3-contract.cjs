/* RAW V597 exact vendor VST3 protocol, read-only at the hardware boundary.
 * Only normalized numeric parameters from discovered vendor controller are allowed.
 * Payload has no screenshots, remote input, file paths or vendor USB commands.
 */
"use strict";
function validate(value){
 if(!value||typeof value!=="object"||Array.isArray(value))return null;
 const keys=Object.keys(value).sort().join(",");
 if(keys!=="id,normalized,seq"&&keys!=="id,normalized,seq,source")return null;
 if(!Number.isSafeInteger(value.id)||value.id<0||value.id>0xFFFFFFFF||
  typeof value.normalized!=="number"||!Number.isFinite(value.normalized)||
  value.normalized<0||value.normalized>1||
  !Number.isSafeInteger(value.seq)||value.seq<1)return null;
 if(Object.hasOwn(value,"source")&&value.source!=="original-bettermaker-vst3")return null;
 return Object.freeze({id:value.id,normalized:value.normalized,seq:value.seq,source:"original-bettermaker-vst3"});
}
module.exports={validate};
