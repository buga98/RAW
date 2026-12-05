/* RAW V5.93 Verified vendor parameter mapping boundary.
 * Prevents arbitrary RAW UI names from silently becoming vendor VST3 writes.
 * A mapping is useful ONLY after host enumerates genuine parameter IDs and scales.
 * Does not call manufacturer APIs on its own.
 */
"use strict";
const {validate}=require("./raw-v592-parameter-contract.cjs");
const ALLOWED=new Set(["eq1Gain","eq1Freq","eq1Q"]);
function acceptManifest(manifest,enumerated){
 if(!manifest||manifest.deviceId!=="bettermaker_eq"||
    !Array.isArray(manifest.parameters)||!Array.isArray(enumerated))return null;
 const known=new Map();
 for(const p of enumerated){
  if(Number.isSafeInteger(p?.id)&&p.id>=0&&p.id<=0xffffffff&&
     typeof p.title==="string"&&p.title.length<=256&&
     typeof p.normalized==="number"&&p.normalized>=0&&p.normalized<=1)
   known.set(p.id,p);
 }
 const entries=new Map(),claimedIds=new Set();
 for(const item of manifest.parameters){
  if(!ALLOWED.has(item?.rawParameter)||entries.has(item.rawParameter)||
     !Number.isSafeInteger(item.hostParamId)||claimedIds.has(item.hostParamId))return null;
  const host=known.get(item.hostParamId);
  if(!host||host.title!==item.hostTitle||item.source!=="VENDOR_VST3_HOST_ENUMERATION")return null;
  if(!Array.isArray(item.probePairs)||item.probePairs.length<2)return null;
  // Verify points against observed vendor host plain->normalized results; never assume linear dB/Hz.
  const sorted=item.probePairs.slice().sort((a,b)=>a.plain-b.plain);
  if(sorted.some(p=>!Number.isFinite(p?.plain)||!Number.isFinite(p?.normalized)||
      p.normalized<0||p.normalized>1)||sorted.some((p,i)=>i>0&&p.plain===sorted[i-1].plain))
   return null;
  entries.set(item.rawParameter,Object.freeze({hostParamId:item.hostParamId,title:host.title,
    probePairs:sorted.map(p=>({plain:p.plain,normalized:p.normalized}))}));
  claimedIds.add(item.hostParamId);
 }
 return entries.size?entries:null;
}
function mapCommand(command,manifest){
 const c=validate(command);
 if(!c||!(manifest instanceof Map))return null;
 const entry=manifest.get(c.parameter);
 if(!entry)return null;
 const exact=entry.probePairs.find(p=>Math.abs(p.plain-c.value)<1e-6);
 // Until verified vendor interpolation rules exist, ONLY observed exact value pairs may be applied.
 if(!exact)return null;
 return Object.freeze({hostParamId:entry.hostParamId,normalized:exact.normalized,seq:c.seq,
  deviceId:c.deviceId,rawParameter:c.parameter,plainValue:c.value});
}
module.exports={acceptManifest,mapCommand};
