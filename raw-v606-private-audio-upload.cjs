/* RAW V606 PRIVATE AUDIO TEST ONLY: native picker, bounded HTTPS stream,
 * dedicated per-role audio credentials. No Firebase lease and NO public users.
 * Never equate upload with an analog master or device access.
 */
"use strict";
const path=require("node:path");
const {endpoint,sendAudio}=require("./raw-v589-send-audio.cjs");
const SESSION=/^[A-Za-z0-9_-]{10,80}$/;
function enabled(env=process.env){
 if(env.RAW_V606_PRIVATE_AUDIO_PILOT!=="1")return false;
 try{return !!endpoint(env.RAW_V589_RELAY_URL)&&
 /^[A-Za-z0-9_-]{43,256}$/.test(env.RAW_V589_CLIENT_TOKEN||"")&&
 SESSION.test(env.RAW_V589_SESSION_ID||"");}catch{return false;}
}
function register({ipcMain,BrowserWindow,dialog,appUrl,env=process.env,send=sendAudio}={}){
 if(!ipcMain||!BrowserWindow||!dialog||!appUrl)throw Error("INVALID_V606_ELECTRON_ADAPTER");
 if(!enabled(env))return false;
 let uploading=false;
 ipcMain.handle("raw-v606-private-audio-upload",async(event)=>{
  const owner=BrowserWindow.fromWebContents(event.sender);
  if(!owner||owner.isDestroyed()||event.sender.getURL().split(/[?#]/)[0]!==appUrl)
   return {ok:false,code:"UNTRUSTED_RENDERER"};
  if(uploading)return {ok:false,code:"UPLOAD_IN_PROGRESS"};
  uploading=true;
  try{
   const pick=await dialog.showOpenDialog(owner,{
    title:"RAW — pošalji originalni WAV/MP3 u Studio",
    properties:["openFile"],
    filters:[{name:"Audio",extensions:["wav","wave","mp3","aif","aiff"]}]
   });
   if(pick.canceled||pick.filePaths?.length!==1)return {ok:false,code:"CANCELLED"};
   const file=pick.filePaths[0];
   if(typeof file!=="string"||!path.isAbsolute(file))return {ok:false,code:"INVALID_FILE_PICK"};
   const result=await send({url:env.RAW_V589_RELAY_URL,
    token:env.RAW_V589_CLIENT_TOKEN,sessionId:env.RAW_V589_SESSION_ID,file});
   return {ok:true,status:"UPLOADED_TO_RELAY_PENDING_STUDIO_ACK",
    name:result.name,bytes:result.size,sha256:result.sha256,jobId:result.jobId};
  }catch(e){return {ok:false,code:/INVALID_AUDIO_SIZE|UNSUPPORTED_AUDIO_FILENAME/.test(e.message)?"INVALID_AUDIO_FILE":
   /UPLOAD_FAILED/.test(e.message)?"RELAY_UPLOAD_REJECTED":"PRIVATE_AUDIO_UPLOAD_FAILED"};}
  finally{uploading=false;}
 });
 return true;
}
module.exports={enabled,register};
