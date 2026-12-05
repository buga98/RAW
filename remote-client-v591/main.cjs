"use strict";
// RAW V591 — isolated, unsigned remote-control pilot (Windows x64).
// Secrets are typed into an isolated local window, never saved to disk.
process.env.RAW_TEST_MODE="1";
process.env.RAW_DESKTOP_BETA="0";
process.env.RAW_V567_REMOTE_PILOT="1";
process.env.RAW_V566_NATIVE_PILOT="0";
process.env.RAW_V590_AUDIO_UPLOAD_PILOT="0";
process.env.RAW_V579_WINDOWED="1";
const {app,BrowserWindow,ipcMain}=require("electron");
const path=require("node:path");
let setupWindow=null,proxy=null,started=false;
function setup(){
 setupWindow=new BrowserWindow({width:530,height:550,minWidth:480,minHeight:500,
  title:"RAW V5.91 — Remote Studio Setup",backgroundColor:"#07111f",
  autoHideMenuBar:true,webPreferences:{
   preload:path.join(__dirname,"setup-preload.cjs"),
   contextIsolation:true,nodeIntegration:false,sandbox:true,webviewTag:false
  }});
 setupWindow.webContents.setWindowOpenHandler(()=>({action:"deny"}));
 setupWindow.webContents.on("will-navigate",(event)=>event.preventDefault());
 setupWindow.loadFile(path.join(__dirname,"setup.html"));
}
ipcMain.handle("raw-v591-start",async(event,input)=>{
 if(!setupWindow||event.sender!==setupWindow.webContents||started)
  return {ok:false,error:"INVALID_STATE"};
 const client=input?.clientToken,local=input?.localToken;
 const pattern=/^[a-zA-Z0-9_-]+$/;
 if(typeof client!=="string"||client.length<40||client.length>256||!pattern.test(client)||
  typeof local!=="string"||local.length<32||local.length>256||!pattern.test(local))
  return {ok:false,error:"Tokeni nisu ispravni. Provjeri oba unosa."};
 try{
  const {createClientProxy}=require("./app/raw-v591-remote-client-proxy.cjs");
  proxy=createClientProxy({relayUrl:"https://raw.lineaplusdev.com",clientToken:client,localToken:local});
  await new Promise((resolve,reject)=>{
    proxy.once("error",reject);
    proxy.listen(7099,"127.0.0.1",resolve);
  });
  // Only after port is bound activate existing Electron RAW remote client.
  process.env.RAW_V567_TOKEN=local;
  started=true;
  const w=setupWindow;setupWindow=null;
  require("./app/index.js");
  // Let RAW create its main window before removing setup, avoiding premature app quit.
  setTimeout(()=>{if(!w.isDestroyed())w.close();},1200);
  return {ok:true};
 }catch(err){
  try{proxy?.close();}catch{} proxy=null;
  return {ok:false,error:err?.code==="EADDRINUSE"?
   "Port 7099 je zauzet. Zatvori drugi RAW Client/Studio Server na ovom računalu.":
   "Ne mogu pokrenuti RAW Client: "+String(err?.message||err).slice(0,120)};
 }
});
app.whenReady().then(setup);
app.on("before-quit",()=>{try{proxy?.close();}catch{}});
app.on("window-all-closed",()=>{app.quit();});