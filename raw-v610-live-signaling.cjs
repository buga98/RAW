/* RAW V610 opt-in WebRTC signaling client.
 * Dedicated role token; no reuse of V597 hardware-control credentials.
 * Only authorized local Electron renderer can request an SDP answer.
 * A studio-side WebRTC source and authenticated offer handler are required.
 */
"use strict";
const {URL}=require("node:url");
const TOKEN=/^[A-Za-z0-9_-]{43,256}$/;
function enabled(env=process.env){
 try{
   const u=new URL(env.RAW_V610_LIVE_SIGNAL_URL);
   return env.RAW_V610_LIVE_PILOT==="1"&&u.protocol==="https:"&&
     !u.username&&!u.password&&!u.search&&!u.hash&&
     u.pathname==="/v610/live/offer"&&TOKEN.test(env.RAW_V610_LIVE_CLIENT_TOKEN||"");
 }catch{return false;}
}
function validateOffer(x){
 return x&&typeof x==="object"&&!Array.isArray(x)&&x.type==="offer"&&
   typeof x.sdp==="string"&&x.sdp.length>=80&&x.sdp.length<=64000&&
   /^v=0\r?\n/.test(x.sdp)&&/m=audio\s/.test(x.sdp)&&
   !/m=video\s/.test(x.sdp)&&!/m=application\s/.test(x.sdp);
}
function validateAnswer(x){
 return x&&x.type==="answer"&&typeof x.sdp==="string"&&
   x.sdp.length>=80&&x.sdp.length<=64000&&
   /^v=0\r?\n/.test(x.sdp)&&/m=audio\s/.test(x.sdp)&&
   !/m=video\s/.test(x.sdp);
}
async function negotiate(offer,{env=process.env,fetchImpl=fetch}={}){
 if(!enabled(env))return {ok:false,code:"LIVE_NOT_CONFIGURED"};
 if(!validateOffer(offer))return {ok:false,code:"INVALID_OFFER"};
 try{
   const response=await fetchImpl(env.RAW_V610_LIVE_SIGNAL_URL,{
     method:"POST",redirect:"error",signal:AbortSignal.timeout(15000),
     headers:{"authorization":"Bearer "+env.RAW_V610_LIVE_CLIENT_TOKEN,
       "content-type":"application/json","cache-control":"no-store"},
     body:JSON.stringify(offer)
   });
   if(response.status!==200)return {ok:false,code:"HTTP_"+response.status};
   if(Number(response.headers?.get?.("content-length")||0)>90000)return {ok:false,code:"ANSWER_TOO_LARGE"};
   const raw=await response.text();
   if(raw.length>90000)return {ok:false,code:"ANSWER_TOO_LARGE"};
   const data=JSON.parse(raw);
   if(!validateAnswer(data.answer))return {ok:false,code:"INVALID_ANSWER"};
   return {ok:true,answer:{type:"answer",sdp:data.answer.sdp}};
 }catch{return {ok:false,code:"SIGNALING_UNAVAILABLE"};}
}
function register({ipcMain,BrowserWindow,appUrl,env=process.env,fetchImpl=fetch}={}){
 if(!ipcMain||!BrowserWindow||!appUrl)throw Error("INVALID_LIVE_ELECTRON_ADAPTER");
 ipcMain.handle("raw-v610-live-offer",(event,offer)=>{
   const owner=BrowserWindow.fromWebContents(event.sender);
   if(!owner||owner.isDestroyed()||event.sender.getURL().split(/[?#]/)[0]!==appUrl)
     return {ok:false,code:"UNTRUSTED_RENDERER"};
   return negotiate(offer,{env,fetchImpl});
 });
}
module.exports={enabled,validateOffer,validateAnswer,negotiate,register};
