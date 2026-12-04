"use strict";
/* RAW V5.84: Temporary NATIVE loading cover above an external Windows VST3
 * editor. The original licensed EditorHost stays VISIBLE (V5.81 regression
 * taught us never to hide it); RAW covers the creation/placement flash.
 * Windows-only. No plugin data, network, shell, or renderer IPC here.
 */
const path=require("node:path");
function createNativeOpeningCover({electron,root,owner,platform=process.platform}){
 const windows=[];
 const {BrowserWindow,screen}=electron;
 const close=()=>{
   for(const w of windows.splice(0)){
     // Windows DWM: destroying a VISIBLE full-screen topmost surface can
     // leave its last composited dark frame behind the original VST3 until
     // another HWND invalidates the region (moving the plugin does that).
     // First remove TOPMOST, then HIDE to force DWM to reveal RAW, only
     // afterwards destroy this temporary stateless window.
     try{
       if(!w.isDestroyed()){
         try{w.setAlwaysOnTop?.(false)}catch{}
         try{w.hide?.()}catch{}
         if(typeof w.destroy==="function")w.destroy();
         else w.close(); // injected fake-window test fallback
       }
     }catch{}
   }
 };
 async function show(){
   if(platform!=="win32"||!owner||owner.isDestroyed())return;
   const ownerDisplay=screen.getDisplayMatching(owner.getBounds());
   const primary=screen.getPrimaryDisplay();
   // EditorHost often first appears at the origin of the primary screen,
   // even when the main RAW workspace lives on a second monitor.
   const displays=[ownerDisplay];
   if(primary.id!==ownerDisplay.id)displays.push(primary);
   const html=path.join(root,"raw-v584-opening-cover.html");
   try{
     for(const display of displays){
       const w=new BrowserWindow({
         x:display.bounds.x,y:display.bounds.y,
         width:display.bounds.width,height:display.bounds.height,
         backgroundColor:"#06101b",frame:false,transparent:false,
         show:false,focusable:false,skipTaskbar:true,
         resizable:false,movable:false,minimizable:false,
         alwaysOnTop:true,
         webPreferences:{nodeIntegration:false,contextIsolation:true,
           sandbox:true,webviewTag:false}
       });
       windows.push(w);
       w.webContents.setWindowOpenHandler(()=>({action:"deny"}));
       w.webContents.on("will-navigate",e=>e.preventDefault());
       await w.loadFile(html);
       if(!w.isDestroyed()){
         w.setAlwaysOnTop(true,"floating");
         w.showInactive();
       }
     }
   }catch(error){
     // Never prevent a real plugin from opening because a cosmetic cover failed.
     close();
     return false;
   }
   return windows.length>0;
 }
 return {show,close};
}
async function withNativeOpeningCover({electron,root,owner,pilot,deviceId,run,platform=process.platform}){
 if(platform!=="win32"||process.env.RAW_V586_NATIVE_COVER==="0")return run();
 const before=pilot.status();
 if(before.deviceId===deviceId&&before.editorReady)return run();
 const cover=createNativeOpeningCover({electron,root,owner,platform});
 const onOwnerClosed=()=>cover.close();
 owner?.on?.("closed",onOwnerClosed);
 try{
   await cover.show();
   const result=await run();
   if(!result?.ok)return result;
   // Window readiness comes only from the PID-validated positioning helper.
   // Always remove the cover, including when a helper fails or a host exits.
   const started=Date.now();
   while(Date.now()-started<12000){
     if(owner?.isDestroyed?.())break;
     const state=pilot.status();
     if(!state.ok||state.deviceId!==deviceId||state.editorReady||state.editorError)break;
     await new Promise(resolve=>setTimeout(resolve,100));
   }
   return result;
 }finally{
   owner?.removeListener?.("closed",onOwnerClosed);
   cover.close();
 }
}
module.exports={createNativeOpeningCover,withNativeOpeningCover};
