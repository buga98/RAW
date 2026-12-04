/* RAW V5.87 — financial settlement PREVIEW contract.
 * No charges, Stripe requests, Firestore writes, or hardware commands.
 * Real billing requires an independently authenticated backend lease and
 * transactionally idempotent wallet debit implementation.
 */
import {rawSumRateCentsV531,rawCostMicrosV531,rawFormatTokensV531} from "./raw-v531-token-math.mjs";
const allowed=new Set(["bettermaker","ngBusComp","ngTubeComp"]);
const rates=Object.freeze({bettermaker:1800,ngBusComp:1500,ngTubeComp:2300});
function reject(code){const e=new Error(code);e.code=code;throw e;}
export function previewStudioTokenUsageV587({chain,elapsedMs,billingMode="demo"}={}){
 if(billingMode!=="demo")reject("REAL_BILLING_NOT_ENABLED");
 if(!Array.isArray(chain)||chain.length<1||chain.length>3||
    new Set(chain).size!==chain.length||chain.some(x=>!allowed.has(x)))
  reject("INVALID_STUDIO_CHAIN");
 if(!Number.isSafeInteger(elapsedMs)||elapsedMs<0||elapsedMs>4*60*60*1000)
  reject("INVALID_STUDIO_DURATION");
 const rateCentsHour=rawSumRateCentsV531(chain.map(id=>rates[id]));
 const previewMicros=rawCostMicrosV531(rateCentsHour,elapsedMs);
 return Object.freeze({
  mode:"DEMO_PREVIEW_ONLY",rateCentsHour,elapsedMs,estimatedMicros:previewMicros,
  estimatedTokens:rawFormatTokensV531(previewMicros),
  chargedMicros:0,realWalletDebited:false,
  studioHardwareVerified:false,masterDelivered:false
 });
}
export function assertProductionBillingNotMountedV587(){
 throw new Error("PRODUCTION_BILLING_REQUIRES_VERIFIED_STUDIO_LEASE");
}
