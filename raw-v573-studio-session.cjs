/* RAW V5.73 Studio Session laboratory — local TEST only; no external payment, account writes or hardware dispatch.
 * All money is demo credit; rates reuse the existing V534 wallet lab catalogue.
 */
"use strict";
const DEVICES=Object.freeze([
 Object.freeze({id:"bettermaker",name:"Bettermaker Mastering Equalizer",short:"Mastering EQ",rateCentsHour:1800,hardware:"verified-pilot",deviceClass:"EQ",detail:"Original VST3 GUI pilot · physical control and audio routing not verified"}),
 Object.freeze({id:"ngBusComp",name:"WesAudio ngBusComp",short:"Stereo Bus Compressor",rateCentsHour:1500,hardware:"not-verified",deviceClass:"COMP",detail:"Original plugin/hardware integration pending"}),
 Object.freeze({id:"ngTubeComp",name:"WesAudio ngTubeComp",short:"Tube Compressor",rateCentsHour:2300,hardware:"not-verified",deviceClass:"TUBE",detail:"Original plugin/hardware integration pending"})
]);
const TOTAL_DEMO_CENTS=2000;
const MAX_SESSION_MS=4*60*60*1000;
const byId=id=>DEVICES.find(x=>x.id===id);
const centsToTokenString=c=>Number((c/100).toFixed(4));
function createStudioSession({clock=()=>performance.now()}={}){
 let chain=["bettermaker"],mode="simulation",phase="setup",startMs=null,
     lastMs=null,elapsedMs=0,consumedMicroCents=0,
     reservation=null,events=[],creditCents=0, funded=false;
 const safeTime=()=>{
   const v=clock();
   if(!Number.isFinite(v)||v<0)throw Error("INVALID_CLOCK");
   return Math.floor(v);
 };
 function rate(){return chain.reduce((sum,id)=>sum+byId(id).rateCentsHour,0);}
 const log=(kind,detail="")=>{
   events.push(Object.freeze({kind,detail,at:safeTime()}));
   if(events.length>40)events.shift();
 };
 function advance(){
   if(phase!=="running")return;
   const now=safeTime();
   const delta=Math.min(MAX_SESSION_MS-elapsedMs,Math.max(0,now-lastMs));
   if(delta<=0){lastMs=now;return;}
   const budget=Math.max(0,creditCents*3600000-consumedMicroCents);
   const maxDelta=rate()===0?0:Math.floor(budget/rate());
   const payable=Math.min(delta,maxDelta);
   consumedMicroCents+=payable*rate();
   elapsedMs+=payable;
   lastMs=now;
   if(payable<delta||elapsedMs>=MAX_SESSION_MS){
     phase="paused";lastMs=null;log("AUTO_PAUSE",payable<delta?"OUT_OF_DEMO_CREDIT":"MAX_SESSION_DURATION");
   }
 }
 function chargeCents(){return consumedMicroCents/3600000;}
 function balance(){return Math.max(0,creditCents-chargeCents());}
 function snapshot(){
   advance();
   const cost=chargeCents();
   return Object.freeze({
     mode,phase,chain:chain.slice(),
     catalogue:DEVICES.map(d=>({...d,selected:chain.includes(d.id),
       usable:mode==="simulation"||d.hardware==="verified-pilot"})),
     rateTokensHour:rate()/100,
     elapsedSeconds:elapsedMs/1000,
     remainingTokens:centsToTokenString(balance()),
     spentTokens:centsToTokenString(cost),
     funded,creditTokens:creditCents/100,
     hardwareSimulation:mode==="simulation",
     reservation:reservation?{...reservation}:null,
     events:events.slice(-15).map(e=>({...e})),
     warning:mode==="simulation"?"TEST TOKEN ACCOUNTING ONLY — no physical audio routing, no real purchase"
       :"BETTERMAKER PILOT ONLY — audio interface, live audio and hardware lease are not connected"
   });
 }
 function configure({nextChain,nextMode}){
   if(phase==="running"||phase==="reserved")throw Error("SESSION_LOCKED");
   if(nextMode!=="simulation"&&nextMode!=="hardware-pilot")throw Error("INVALID_SESSION_MODE");
   if(!Array.isArray(nextChain)||nextChain.length<1||nextChain.length>3||
      new Set(nextChain).size!==nextChain.length||nextChain.some(id=>!byId(id)))throw Error("INVALID_CHAIN");
   if(nextMode==="hardware-pilot" && (nextChain.length!==1||nextChain[0]!=="bettermaker"))
     throw Error("HARDWARE_NOT_VERIFIED");
   chain=nextChain.slice();mode=nextMode;phase="setup";reservation=null;elapsedMs=0;consumedMicroCents=0;startMs=null;lastMs=null;
   log("CONFIGURE",mode+":"+chain.join(","));
   return snapshot();
 }
 function topUp(){
   if(funded)throw Error("DEMO_CREDIT_ALREADY_FUNDED");
   funded=true;creditCents=TOTAL_DEMO_CENTS;log("DEMO_CREDIT",String(TOTAL_DEMO_CENTS));
   return snapshot();
 }
 function reserve(){
   advance();
   if(!funded||balance()<=0)throw Error("NO_DEMO_CREDIT");
   if(phase!=="setup"&&phase!=="paused")throw Error("INVALID_RESERVATION_STATE");
   if(mode==="hardware-pilot"&&(chain.length!==1||chain[0]!=="bettermaker"))throw Error("HARDWARE_NOT_VERIFIED");
   if(!reservation)reservation={id:"LOCAL-TEST",status:"simulated-slot",deviceIds:chain.slice()};
   phase="reserved";log("RESERVE","LOCAL_TEST_ONLY");
   return snapshot();
 }
 function start(){
   advance();
   if(phase!=="reserved"&&phase!=="paused")throw Error("SESSION_NOT_RESERVED");
   if(!reservation)throw Error("SESSION_NOT_RESERVED");
   if(balance()<=0)throw Error("NO_DEMO_CREDIT");
   lastMs=safeTime();if(startMs===null)startMs=lastMs;
   phase="running";log("START",mode);
   return snapshot();
 }
 function pause(){
   advance();if(phase!=="running")throw Error("SESSION_NOT_RUNNING");
   phase="paused";lastMs=null;log("PAUSE");return snapshot();
 }
 function end(){
   advance();if(phase==="ended"||phase==="setup")throw Error("NO_ACTIVE_SESSION");
   phase="ended";lastMs=null;reservation=null;log("END","DEMO_ONLY");
   return snapshot();
 }
 function reset(){
   if(phase==="running")throw Error("PAUSE_FIRST");
   chain=["bettermaker"];mode="simulation";phase="setup";startMs=null;
   lastMs=null;elapsedMs=0;consumedMicroCents=0;reservation=null;events=[];creditCents=0;funded=false;
   log("RESET");return snapshot();
 }
 function command(name,arg){
   switch(name){
    case "status":return snapshot();
    case "configure":return configure(arg||{});
    case "fund":return topUp();
    case "reserve":return reserve();
    case "start":return start();
    case "pause":return pause();
    case "end":return end();
    case "reset":return reset();
    default:throw Error("INVALID_SESSION_COMMAND");
   }
 }
 return Object.freeze({command,snapshot});
}
module.exports={DEVICES,TOTAL_DEMO_CENTS,createStudioSession};
