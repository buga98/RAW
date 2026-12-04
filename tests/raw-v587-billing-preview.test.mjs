import test from "node:test";
import assert from "node:assert/strict";
import {previewStudioTokenUsageV587,assertProductionBillingNotMountedV587} from "../raw-v587-billing-preview.mjs";

test("V587 production-like token preview uses exact V531 integer math but never debits",()=>{
 const a=previewStudioTokenUsageV587({chain:["bettermaker","ngBusComp","ngTubeComp"],elapsedMs:3600000});
 assert.equal(a.rateCentsHour,5600);
 assert.equal(a.estimatedTokens,"56.0000");
 assert.equal(a.chargedMicros,0);
 assert.equal(a.realWalletDebited,false);
 assert.equal(a.mode,"DEMO_PREVIEW_ONLY");
 const b=previewStudioTokenUsageV587({chain:["ngBusComp"],elapsedMs:300000});
 assert.equal(b.estimatedTokens,"1.2500");
});
test("V587 arbitrary pricing, long runtime and premature real billing fail closed",()=>{
 assert.throws(()=>previewStudioTokenUsageV587({chain:["bettermaker","bettermaker"],elapsedMs:10}),/INVALID_STUDIO_CHAIN/);
 assert.throws(()=>previewStudioTokenUsageV587({chain:["attacker_device"],elapsedMs:10}),/INVALID_STUDIO_CHAIN/);
 assert.throws(()=>previewStudioTokenUsageV587({chain:["bettermaker"],elapsedMs:5.1}),/INVALID_STUDIO_DURATION/);
 assert.throws(()=>previewStudioTokenUsageV587({chain:["bettermaker"],elapsedMs:3600000,billingMode:"real"}),/REAL_BILLING_NOT_ENABLED/);
 assert.throws(()=>assertProductionBillingNotMountedV587(),/PRODUCTION_BILLING_REQUIRES_VERIFIED_STUDIO_LEASE/);
});
