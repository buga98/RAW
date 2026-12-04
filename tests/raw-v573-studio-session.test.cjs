"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {DEVICES,createStudioSession}=require("../raw-v573-studio-session.cjs");
test("V573 catalog offers all three devices and reuses RAW V534 hourly test rates",()=>{
 assert.deepEqual(DEVICES.map(d=>d.id),["bettermaker","ngBusComp","ngTubeComp"]);
 assert.deepEqual(DEVICES.map(d=>d.rateCentsHour),[1800,1500,2300]);
});
test("V573 three-device chain can be selected and reordered; billing derives from selected chain",()=>{
 let t=1000;
 const model=createStudioSession({clock:()=>t});
 const s=model.command("configure",{nextChain:["ngTubeComp","bettermaker","ngBusComp"],nextMode:"simulation"});
 assert.deepEqual(s.chain,["ngTubeComp","bettermaker","ngBusComp"]);
 assert.equal(s.rateTokensHour,56);
 assert.equal(s.hardwareSimulation,true);
 assert.equal(s.catalogue.length,3);
});
test("V573 test wallet, reservation and running credits use elapsed time and pause deterministically",()=>{
 let t=1000;const m=createStudioSession({clock:()=>t});
 assert.equal(m.snapshot().remainingTokens,0);
 m.command("fund");
 assert.equal(m.command("status").remainingTokens,20);
 m.command("reserve");
 assert.equal(m.command("status").phase,"reserved");
 m.command("start");t+=60000;
 const run=m.command("status");
 assert.equal(run.phase,"running");
 assert.equal(run.elapsedSeconds,60);
 assert.equal(run.remainingTokens<20,true);
 assert.equal(run.spentTokens>0,true);
 m.command("pause");
 const stored=m.command("status").spentTokens;
 t+=3600000;
 assert.equal(m.command("status").spentTokens,stored);
 m.command("start");t+=30000;
 assert.equal(m.command("status").spentTokens>stored,true);
 m.command("end");
 assert.equal(m.command("status").phase,"ended");
});
test("V573 change of chain while reserved or running is denied, physical pilot rejects unverified devices",()=>{
 let t=0;const m=createStudioSession({clock:()=>t});
 assert.throws(()=>m.command("configure",{nextChain:["bettermaker","ngTubeComp"],nextMode:"hardware-pilot"}),/HARDWARE_NOT_VERIFIED/);
 assert.equal(m.command("configure",{nextChain:["bettermaker"],nextMode:"hardware-pilot"}).mode,"hardware-pilot");
 m.command("fund");m.command("reserve");
 assert.throws(()=>m.command("configure",{nextChain:["ngBusComp"],nextMode:"simulation"}),/SESSION_LOCKED/);
 m.command("start");
 assert.throws(()=>m.command("configure",{nextChain:["bettermaker"],nextMode:"simulation"}),/SESSION_LOCKED/);
});
test("V573 every session is explicit demo only: no real money or remote hardware dispatch",()=>{
 const source=require("node:fs").readFileSync(require("node:path").join(__dirname,"..","raw-v573-studio-session.cjs"),"utf8");
 assert.doesNotMatch(source,/(fetch\(|https?:\/\/|stripe|firebase|child_process|execFile|spawn\()/i);
 const m=createStudioSession();
 assert.match(m.snapshot().warning,/TEST TOKEN ACCOUNTING ONLY/);
 assert.throws(()=>m.command("configure",{nextChain:["bettermaker","bettermaker"],nextMode:"simulation"}),/INVALID_CHAIN/);
 assert.throws(()=>m.command("start"),/SESSION_NOT_RESERVED/);
});
test("V573 credits auto-pause on exhaustion; reset requires a stopped session",()=>{
 let t=0;const m=createStudioSession({clock:()=>t});
 m.command("configure",{nextChain:["ngTubeComp","ngBusComp","bettermaker"],nextMode:"simulation"});
 m.command("fund");m.command("reserve");m.command("start");
 assert.throws(()=>m.command("reset"),/PAUSE_FIRST/);
 t+=2*60*60*1000;
 const s=m.command("status");
 assert.equal(s.phase,"paused");assert.equal(s.remainingTokens,0);
 assert.equal(s.elapsedSeconds<2*60*60,true);
 assert.equal(s.events.some(e=>e.kind==="AUTO_PAUSE"),true);
 m.command("reset");assert.equal(m.snapshot().remainingTokens,0);
});
