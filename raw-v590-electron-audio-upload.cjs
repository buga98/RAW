/* RAW V5.90 — opt-in, main-process HTTPS upload from Mac/Windows Electron.
 * Filesystem path is returned ONLY by native chooser; renderer never chooses
 * arbitrary local paths or remote URLs and has NO access to studio machine.
 */
"use strict";
const path=require("node:path");
const {endpoint}=require("./raw-v589-send-audio.cjs");
const {sendWithSession}=require("./raw-v590-grant-upload-client.cjs");
const SESSION=/^[A-Za-z0-9_-]{10,80}$/;
function enabled(env=process.env){
 if(env.RAW_V590_AUDIO_UPLOAD_PILOT!=="1"||
    env.RAW_DESKTOP_BETA==="1")return false;
 try{endpoint(env.RAW_V590_RELAY_URL);return true;}
 catch{return false;}
}
function register({ipcMain,BrowserWindow,dialog,appUrl,env=process.env,
 send=sendWithSession}={}){
 if(!ipcMain||!BrowserWindow||!dialog||typeof appUrl!=="string")
  throw Error("ELECTRON_UPLOAD_ADAPTER_REQUIRED");
 if(!enabled(env))return false;
 let uploading=false;
 ipcMain.handle("raw-v590-pick-and-upload",async(event,request)=>{
  const owner=BrowserWindow.fromWebContents(event.sender);
  const fromUrl=event.sender?.getURL()?.split(/[?#]/)[0];
  if(!owner||owner.isDestroyed()||fromUrl!==appUrl)
   return {ok:false,code:"UNTRUSTED_RENDERER"};
  if(uploading)return {ok:false,code:"UPLOAD_IN_PROGRESS"};
  const idToken=request?.idToken,sessionId=request?.sessionId;
  if(typeof idToken!=="string"||idToken.length<10||idToken.length>8192||
     !SESSION.test(sessionId||""))
   return {ok:false,code:"IDENTITY_AND_ACTIVE_LEASE_REQUIRED"};
  uploading=true;
  try{
   const choice=await dialog.showOpenDialog(owner,{
    title:"Send original audio to reserved RAW Studio",
    properties:["openFile"],filters:[{name:"Audio files",extensions:["wav","wave","aif","aiff","mp3"]}]
   });
   if(choice.canceled||!Array.isArray(choice.filePaths)||choice.filePaths.length!==1)
    return {ok:false,code:"CANCELLED"};
   const file=choice.filePaths[0];
   if(typeof file!=="string"||!path.isAbsolute(file))
    return {ok:false,code:"INVALID_FILE_PICKER_RESULT"};
   const result=await send({url:env.RAW_V590_RELAY_URL,idToken,sessionId,file});
   return {ok:true,jobId:result.jobId,sha256:result.sha256,size:result.size,
    status:"STUDIO_DOWNLOAD_PENDING"};
  }catch(e){
   // Do not leak credentials, absolute paths or network stack traces to renderer.
   return {ok:false,code:/GRANT_REJECTED/.test(e.message)?"STUDIO_LEASE_AUTH_REJECTED":
    /UPLOAD_FAILED/.test(e.message)?"STUDIO_UPLOAD_REJECTED":"STUDIO_UPLOAD_FAILED"};
  }finally{uploading=false;}
 });
 return true;
}
module.exports={enabled,register};
