"use strict";
// RAW V607 PRIVATE INTEL MAC pilot. Mac locally opens the vendor VST3,
// captures its genuine parameter changes and forwards to V602 Windows Studio.
process.env.RAW_TEST_MODE="1";
process.env.RAW_DESKTOP_BETA="0";
process.env.RAW_V567_REMOTE_PILOT="0";
process.env.RAW_V566_NATIVE_PILOT="0";
process.env.RAW_V590_AUDIO_UPLOAD_PILOT="0";
process.env.RAW_V592_PARAMETER_PILOT="1";
process.env.RAW_V591_RELAY_URL="https://raw.lineaplusdev.com";
process.env.RAW_V579_WINDOWED="1";
process.env.RAW_V594_BUNDLED_HOST="1";
process.env.RAW_V595_NATIVE_CAPTURE="1";
process.env.RAW_V597_UNIVERSAL_PILOT="1";
const {app,BrowserWindow,ipcMain}=require("electron");
const path=require("node:path");
let setupWindow=null,started=false;
function setup(){
 setupWindow=new BrowserWindow({
  width:540,height:460,minWidth:480,minHeight:420,
  title:"RAW V607 — Intel Mac Studio Client",
  backgroundColor:"#07111f",autoHideMenuBar:true,
  webPreferences:{preload:path.join(__dirname,"setup-preload.cjs"),
   contextIsolation:true,nodeIntegration:false,sandbox:true,webviewTag:false}
 });
 setupWindow.webContents.setWindowOpenHandler(()=>({action:"deny"}));
 setupWindow.webContents.on("will-navigate",e=>e.preventDefault());
 setupWindow.loadFile(path.join(__dirname,"setup.html"));
}
ipcMain.handle("raw-v595-start",async(event,input)=>{
 if(!setupWindow||event.sender!==setupWindow.webContents||started)
  return {ok:false,error:"INVALID_STATE"};
 const token=input?.clientToken;
 if(typeof token!=="string"||!/^[A-Za-z0-9_-]{40,256}$/.test(token))
  return {ok:false,error:"Unesi valjani RAW CLIENT token."};
 try{
  process.env.RAW_V591_CLIENT_TOKEN=token;
  started=true;
  const old=setupWindow;setupWindow=null;
  require("./app/index.js");
  setTimeout(()=>{if(!old.isDestroyed())old.close()},1200);
  return {ok:true};
 }catch(e){started=false;setupWindow=setupWindow||
  BrowserWindow.getAllWindows().find(w=>!w.isDestroyed())||null;
  return {ok:false,error:"RAW startup: "+String(e.message).slice(0,120)}}
});
app.whenReady().then(setup);
app.on("window-all-closed",()=>app.quit());
