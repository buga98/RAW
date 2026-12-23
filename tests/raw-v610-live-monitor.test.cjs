/* RAW V610 fail-closed audio signaling tests. No network or audio devices. */
"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..");
const sig=require("../raw-v610-live-signaling.cjs");
const goodEnv={
 RAW_V610_LIVE_PILOT:"1",
 RAW_V610_LIVE_SIGNAL_URL:"https://raw.lineaplusdev.com/v610/live/offer",
 RAW_V610_LIVE_CLIENT_TOKEN:"A".repeat(64)
};
const sdp="v=0\r\no=- 1 1 IN IP4 127.0.0.1\r\ns=RAW\r\nt=0 0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\na=recvonly\r\n";
test("V610 audio signaling disabled unless explicitly enabled and HTTPS authenticated",()=>{
 assert.equal(sig.enabled({}),false);
 assert.equal(sig.enabled(goodEnv),true);
 assert.equal(sig.enabled({...goodEnv,RAW_V610_LIVE_PILOT:"0"}),false);
 assert.equal(sig.enabled({...goodEnv,RAW_V610_LIVE_CLIENT_TOKEN:""}),false);
 assert.equal(sig.enabled({...goodEnv,RAW_V610_LIVE_SIGNAL_URL:"http://raw.lineaplusdev.com/v610/live/offer"}),false);
 assert.equal(sig.enabled({...goodEnv,RAW_V610_LIVE_SIGNAL_URL:"https://raw.lineaplusdev.com/v597/client/command"}),false);
});
test("V610 rejects unsolicited tracks and malformed SDP",()=>{
 assert.equal(sig.validateOffer({type:"offer",sdp}),true);
 assert.equal(sig.validateOffer({type:"answer",sdp}),false);
 assert.equal(sig.validateOffer({type:"offer",sdp:sdp+"m=video 9 RTP/AVP 96\r\n"}),false);
 assert.equal(sig.validateOffer({type:"offer",sdp:sdp+"m=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n"}),false);
 assert.equal(sig.validateAnswer({type:"answer",sdp}),true);
});
test("V610 rejects invalid offers before any network call",async()=>{
 let called=0;
 const r=await sig.negotiate({type:"offer",sdp:"bad"},{
  env:goodEnv,fetchImpl:async()=>{called++;throw Error("SHOULD_NOT_CALL");}
 });
 assert.deepEqual(r,{ok:false,code:"INVALID_OFFER"});assert.equal(called,0);
});
test("V610 only returns validated answer",async()=>{
 const r=await sig.negotiate({type:"offer",sdp},{
  env:goodEnv,fetchImpl:async(url,options)=>{
   assert.equal(url,goodEnv.RAW_V610_LIVE_SIGNAL_URL);
   assert.equal(options.method,"POST");
   assert.equal(options.redirect,"error");
   assert.equal(options.headers.authorization,"Bearer "+goodEnv.RAW_V610_LIVE_CLIENT_TOKEN);
   return {status:200,headers:{get:()=>null},text:async()=>JSON.stringify({answer:{type:"answer",sdp}})};
  }
 });
 assert.deepEqual(r,{ok:true,answer:{type:"answer",sdp}});
});
test("V610 audio preferences are additive and do not modify known original transport sources",()=>{
 const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
 assert.match(html,/raw-v609-simple-control-room\.js/);
 assert.match(html,/raw-v610-audio-output-ui\.js/);
 assert.match(html,/raw-v610-live-monitor\.js/);
 const main=fs.readFileSync(path.join(root,"index.js"),"utf8");
 assert.match(main,/raw-v597-original-parameter/);
 assert.match(main,/raw-v610-live-signaling/);
 const preload=fs.readFileSync(path.join(root,"preload.js"),"utf8");
 assert.match(preload,/liveV610/);
});
