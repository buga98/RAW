/* RAW V569: original remote vendor editor INSIDE RAW Control Room.
 * This is a genuine vendor HWND image, not a recreation of its controls.
 * The studio remains the sole owner of the actual analog hardware.
 */
"use strict";
(()=>{
 const screen=document.getElementById("plugin");
 const host=document.getElementById("pluginHost");
 if(!screen||!host||!window.RAWNative?.remoteV567)return;
 let connected=false,busy=false,timer=null,dragging=false,mousePointerId=null;
 let last={x:.5,y:.5},seq=0,pollMs=450;
 const section=document.createElement("section");
 section.id="rawV569NativePanel";
 section.hidden=true;
 section.className="raw-v569-panel";
 section.innerHTML=`
 <div class="raw-v569-toolbar">
   <div><strong>RAW · Original Bettermaker VST3</strong>
     <small>Studio Native Hardware · Remote Control</small></div>
   <div class="raw-v569-buttons">
     <span id="rawV569Status" role="status">Not connected</span>
     <button id="rawV569Connect" type="button" class="ghost-btn">Connect Studio</button>
     <button id="rawV569Disconnect" type="button" class="ghost-btn">Disconnect</button>
   </div>
 </div>
 <div class="raw-v569-canvas"><div id="rawV569Empty">Connect to the Windows RAW Studio Server to see the <b>original</b> Bettermaker GUI.</div>
 <img id="rawV569Image" alt="Original vendor Bettermaker VST3 window, live from the Windows studio" draggable="false" hidden></div>
 <div class="raw-v569-foot">PRIVATE HARDWARE PILOT · Actual analog device · No audio monitoring or analog print yet · Windows plugin must be visible and unobstructed</div>`;
 host.parentElement.insertBefore(section,host);
 const image=section.querySelector("#rawV569Image");
 const status=section.querySelector("#rawV569Status");
 const empty=section.querySelector("#rawV569Empty");
 function say(text){status.textContent=text;}
 async function call(payload){
   try{return await window.RAWNative.remoteV567(payload);}
   catch{return {ok:false,code:"REMOTE_IPC_FAILURE"};}
 }
 function point(e){
   const b=image.getBoundingClientRect();
   return {x:Math.min(1,Math.max(0,(e.clientX-b.left)/b.width)),
           y:Math.min(1,Math.max(0,(e.clientY-b.top)/b.height))};
 }
 async function mouse(action,p){
   const result=await call({kind:"pointer",action,x:p.x,y:p.y});
   if(!result.ok)say("Pointer: "+(result.code||"Unavailable"));
 }
 function release(){
   if(!dragging)return;
   dragging=false;mousePointerId=null;
   void mouse("up",last);
 }
 function disconnect(){
   connected=false;seq++;
   clearTimeout(timer);timer=null;
   release();say("Disconnected");
 }
 async function frame(session){
   if(!connected||busy||session!==seq)return;
   busy=true;
   const start=performance.now();
   try{
     const r=await call({kind:"frame"});
     if(session!==seq||!connected)return;
     if(!r.ok){say(r.code||"Studio unavailable");return;}
     image.src="data:image/jpeg;base64,"+r.image;
     image.hidden=false;
     empty.hidden=true;
     say("Studio connected · "+Math.round(performance.now()-start)+" ms frame");
   }finally{
     busy=false;
     if(connected&&session===seq)timer=setTimeout(()=>frame(session),pollMs);
   }
 }
 async function connect(){
   disconnect();say("Connecting to studio…");
   const r=await call({kind:"status"});
   if(!r.ok){say(r.code||"No studio connection");return;}
   connected=true;const session=++seq;
   void frame(session);
 }
 image.addEventListener("pointerdown",e=>{
   if(!connected||e.button!==0)return;
   dragging=true;mousePointerId=e.pointerId;
   image.setPointerCapture(e.pointerId);
   last=point(e);void mouse("down",last);e.preventDefault();
 });
 let lastMove=0;
 image.addEventListener("pointermove",e=>{
   if(!connected||!dragging||e.pointerId!==mousePointerId)return;
   const now=performance.now();if(now-lastMove<42)return;
   lastMove=now;last=point(e);void mouse("move",last);
 });
 function end(e){
   if(!dragging)return;
   last=point(e);release();
   try{image.releasePointerCapture(e.pointerId);}catch{}
 }
 image.addEventListener("pointerup",end);
 image.addEventListener("pointercancel",end);
 window.addEventListener("blur",release);
 window.addEventListener("beforeunload",disconnect);
 section.querySelector("#rawV569Connect").addEventListener("click",connect);
 section.querySelector("#rawV569Disconnect").addEventListener("click",disconnect);
 async function enable(){
   try{
     const r=await window.RAWNative.getRuntimeInfo();
     if(!r?.testMode||!r?.localApp)return;
     // A Windows-only studio intentionally does not launch the Mac client panel.
     if(r.runtimePlatform==="win32"&&!r.remotePilotEnabled)return;
     if(!r.remotePilotEnabled){
       // Explain missing launcher token instead of silently hiding Bettermaker,
       // and never invoke IPC when no Electron handler is installed.
       section.hidden=false;
       say("Mac studio connection not configured");
       empty.textContent="RAW remote studio is not enabled. Quit RAW, then launch it from Terminal with RAW_V567_REMOTE_PILOT=1 and your private RAW_V567_TOKEN. Keep the existing SSH tunnel on port 7099.";
       section.querySelector("#rawV569Connect").disabled=true;
       return;
     }
     // Do not show the hardware panel unless the explicit V567/V569 pilot is enabled.
     const s=await call({kind:"status"});
     // A disconnected SSH tunnel should still display the panel if the RAW
     // pilot is enabled; disabled IPC returns REMOTE_PILOT_DISABLED.
     if(s.code==="REMOTE_PILOT_DISABLED"||s.code==="UNTRUSTED_VIEWER")return;
     section.hidden=false;
     say(s.ok?"Studio available":"Studio offline · connect when ready");
   }catch{}
 }
 void enable();
})();
