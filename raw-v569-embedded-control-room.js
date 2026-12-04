/* RAW V572 — Studio Hardware Console
 * Native original vendor editor inside RAW; no imitation plugin and no desktop-control API.
 * Client-side responsive viewport, zoom, connected diagnostics and bounded pointer events.
 */
"use strict";
(()=>{
 const screen=document.getElementById("plugin"),host=document.getElementById("pluginHost");
 if(!screen||!host||!window.RAWNative?.remoteV567)return;
 const section=document.createElement("section");
 section.id="rawV569NativePanel";
 section.hidden=true;section.className="raw-v569-panel";
 section.innerHTML=`
 <div class="raw-v569-toolbar">
   <div class="raw-v572-heading"><span class="raw-v572-live-led" id="rawV572Led"></span>
     <div><strong>RAW · Bettermaker Mastering Equalizer</strong>
     <small>ORIGINAL VST3 · REMOTE ANALOG STUDIO</small></div></div>
   <div class="raw-v569-buttons">
     <span id="rawV569Status" role="status">Studio disconnected</span>
     <button id="rawV572Focus" type="button" class="ghost-btn">Focus Studio</button>
     <button id="rawV569Connect" type="button" class="ghost-btn">Connect Studio</button>
     <button id="rawV569Disconnect" type="button" class="ghost-btn">Disconnect</button>
   </div>
 </div>
 <div id="rawV576Selector" class="raw-v576-selector" hidden>
   <div><strong>Original studio VST3</strong><small>Windows-only · choose one native vendor editor</small></div>
   <button type="button" data-native-device="bettermaker">Bettermaker MEQ</button>
   <button type="button" data-native-device="ngBusComp">WesAudio ngBusComp</button>
   <button type="button" data-native-device="ngTubeComp">WesAudio ngTubeComp</button>
   <button type="button" id="rawV576Stop" class="ghost-btn">Close Plugin</button>
 </div>
 <div id="rawV576NativeMessage" class="raw-v576-message" hidden role="status"></div>
 <div class="raw-v572-controlbar">
   <div class="raw-v572-zoom">
     <button id="rawV572Fit" type="button" aria-label="Fit plugin to RAW window" class="ghost-btn">Fit</button>
     <button id="rawV572Minus" type="button" aria-label="Reduce plugin zoom" class="ghost-btn">−</button>
     <output id="rawV572Zoom" aria-live="polite">Fit</output>
     <button id="rawV572Plus" type="button" aria-label="Increase plugin zoom" class="ghost-btn">+</button>
     <button id="rawV572Native" type="button" aria-label="Show plugin at original pixel size" class="ghost-btn">100%</button>
   </div>
   <div class="raw-v572-metrics" aria-live="off">
      <span><b id="rawV572Fps">0</b> FPS</span>
      <span><b id="rawV572Latency">—</b> ms</span>
      <span id="rawV572Resolution">—</span>
   </div>
 </div>
 <div class="raw-v569-canvas" id="rawV572Viewport">
   <div id="rawV569Empty">Connect Studio to view the original Bettermaker hardware editor directly in RAW.</div>
   <img id="rawV569Image" alt="Original Bettermaker VST3 control window streamed from Windows studio" draggable="false" hidden>
 </div>
 <div class="raw-v569-foot"><span>SECURE LOCAL PILOT · ACTUAL ANALOG HARDWARE</span>
   <span>VISUAL CONTROL ONLY — AUDIO ENGINE NOT CONNECTED</span></div>`;
 host.parentElement.insertBefore(section,host);
 const $=id=>section.querySelector("#"+id);
 const image=$("rawV569Image"),status=$("rawV569Status"),empty=$("rawV569Empty"),viewport=$("rawV572Viewport");
 const led=$("rawV572Led"),fpsLabel=$("rawV572Fps"),latencyLabel=$("rawV572Latency"),resLabel=$("rawV572Resolution"),zoomLabel=$("rawV572Zoom");
 let connected=false,fetching=false,timer=null,dragging=false,dragId=null,focused=false;
 const nativeGroup=$("rawV576Selector"),nativeMessage=$("rawV576NativeMessage");
 let windowsStudio=false;
 function nativeNotice(message){nativeMessage.hidden=false;nativeMessage.textContent=message;}
 async function nativeCommand(command,deviceId){
   try{return await window.RAWNative.nativeStudioV576(command,deviceId);}
   catch{return {ok:false,code:"LOCAL_NATIVE_IPC_UNAVAILABLE"};}
 }
 function updateNativeSelected(id){
   for(const btn of nativeGroup.querySelectorAll("[data-native-device]")){
     btn.classList.toggle("selected",btn.dataset.nativeDevice===id);
   }
 }
 nativeGroup.addEventListener("click",async e=>{
   const button=e.target.closest("[data-native-device]");
   if(!button||!windowsStudio)return;
   const id=button.dataset.nativeDevice;
   button.disabled=true;
   const current=await nativeCommand("status");
   if(current.ok&&current.deviceId===id){
     updateNativeSelected(id);nativeNotice("This original VST3 is already running. Click Connect Studio to see it inside RAW.");
   }else if(current.ok&&current.deviceId){
     nativeNotice("Close the current original VST3 before switching to another hardware editor.");
   }else{
     const r=await nativeCommand("launch",id);
     if(r.ok){
       updateNativeSelected(id);
       nativeNotice("Original vendor VST3 host started. Click Connect Studio when its window is visible.");
     }else nativeNotice((r.code||"VST3_UNAVAILABLE")+
       (r.code==="ORIGINAL_VST3_NOT_INSTALLED"?" · Install original WesAudio VST3 from wesaudio.com/download first.":""));
   }
   button.disabled=false;
 });
 $("rawV576Stop").addEventListener("click",async()=>{
   if(!windowsStudio)return;
   disconnect();
   const r=await nativeCommand("stop");
   if(r.ok){updateNativeSelected(null);nativeNotice("Native plugin host close requested.");}
   else nativeNotice(r.code||"Unable to close native host");
 });

 let last={x:.5,y:.5},seq=0,zoom=0,originalWidth=1280,frameTimes=[],pointerChain=Promise.resolve(),lastMove=0;
 function say(t){status.textContent=t;}
 function call(p){return Promise.resolve().then(()=>window.RAWNative.remoteV567(p)).catch(()=>({ok:false,code:"REMOTE_IPC_FAILURE"}));}
 function applyZoom(){
   const effective=zoom===0?Math.min(1,(viewport.clientWidth-16)/Math.max(originalWidth,1)):zoom;
   image.style.width=Math.max(1,Math.round(originalWidth*effective))+"px";
   image.style.maxWidth="none";
   zoomLabel.textContent=zoom===0?"Fit":Math.round(zoom*100)+"%";
 }
 function point(e){
   const b=image.getBoundingClientRect();
   return {x:Math.min(1,Math.max(0,(e.clientX-b.left)/Math.max(1,b.width))),
           y:Math.min(1,Math.max(0,(e.clientY-b.top)/Math.max(1,b.height)))};
 }
 function mouse(action,p){
   // Guarantee that mouse-up cannot overtake preceding pointer operations.
   const op=pointerChain.then(()=>call({kind:"pointer",action,x:p.x,y:p.y}));
   pointerChain=op.then(r=>{if(!r.ok)say("Pointer: "+(r.code||"Unavailable"));}).catch(()=>{});
   return pointerChain;
 }
 function release(){
   if(!dragging)return;
   dragging=false;dragId=null;
   void mouse("up",last);
 }
 function disconnect(){
   connected=false;seq++;clearTimeout(timer);timer=null;
   release();led.classList.remove("connected");say("Studio disconnected");
 }
 async function frame(session){
   if(!connected||fetching||session!==seq)return;
   if(document.hidden||!screen.classList.contains("active")){
     timer=setTimeout(()=>frame(session),850);return;
   }
   fetching=true;
   const start=performance.now();
   try{
     const r=await call({kind:"frame"});
     if(session!==seq||!connected)return;
     if(!r.ok){say(r.code||"Studio unavailable");led.classList.remove("connected");return;}
     image.src="data:image/jpeg;base64,"+r.image;
     originalWidth=r.width;
     if(image.hidden){image.hidden=false;empty.hidden=true;}
     resLabel.textContent=r.width+" × "+r.height+" · "+(r.captureScope||"original")+" · "+(r.captureMode||"capture");
     applyZoom();
     const ms=Math.round(performance.now()-start);
     latencyLabel.textContent=String(ms);
     const now=performance.now();
     frameTimes.push(now);
     while(frameTimes.length&&now-frameTimes[0]>3000)frameTimes.shift();
     fpsLabel.textContent=(frameTimes.length/Math.min(3,Math.max(.5,(now-(frameTimes[0]||now))/1000))).toFixed(1);
     say("Original plugin connected");led.classList.add("connected");
   }finally{
     fetching=false;
     if(connected&&session===seq)timer=setTimeout(()=>frame(session),80);
   }
 }
 async function connect(){
   disconnect();say("Connecting to studio…");
   const r=await call({kind:"status"});
   if(!r.ok){say(r.code||"Studio unavailable");return;}
   frameTimes=[];connected=true;const session=++seq;void frame(session);
 }
 function focusMode(on){
   focused=on;
   section.classList.toggle("raw-v572-focus-mode",on);
   document.body.classList.toggle("raw-v572-body-focus",on);
   $("rawV572Focus").textContent=on?"Exit Focus":"Focus Studio";
   requestAnimationFrame(applyZoom);
 }
 $("rawV572Focus").addEventListener("click",()=>focusMode(!focused));
 document.addEventListener("keydown",e=>{
   if(e.key==="Escape"&&focused){focusMode(false);e.preventDefault();}
 });
 function setZoom(z){zoom=z;applyZoom();}
 $("rawV569Connect").addEventListener("click",connect);
 $("rawV569Disconnect").addEventListener("click",disconnect);
 $("rawV572Fit").addEventListener("click",()=>setZoom(0));
 $("rawV572Native").addEventListener("click",()=>setZoom(1));
 $("rawV572Minus").addEventListener("click",()=>setZoom(Math.max(.45,(zoom||Math.min(1,(viewport.clientWidth-16)/originalWidth))-.1)));
 $("rawV572Plus").addEventListener("click",()=>setZoom(Math.min(2.0,(zoom||Math.min(1,(viewport.clientWidth-16)/originalWidth))+.1)));
 const observer=typeof ResizeObserver==="function"?new ResizeObserver(()=>{if(zoom===0)applyZoom();}):null;
 observer?.observe(viewport);
 image.addEventListener("pointerdown",e=>{
   if(!connected||e.button!==0)return;
   dragging=true;dragId=e.pointerId;image.setPointerCapture(e.pointerId);
   last=point(e);void mouse("down",last);e.preventDefault();
 });
 image.addEventListener("pointermove",e=>{
   if(!connected||!dragging||e.pointerId!==dragId)return;
   const now=performance.now();if(now-lastMove<45)return;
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
 window.addEventListener("beforeunload",()=>{disconnect();focusMode(false);});
 async function enable(){
   try{
     const info=await window.RAWNative.getRuntimeInfo();
     if(!info?.testMode||!info?.localApp)return;
     windowsStudio=info.runtimePlatform==="win32"&&info.localStudioNativeEnabled;
     nativeGroup.hidden=!windowsStudio;
     if(info.runtimePlatform==="win32"&&!info.remotePilotEnabled)return;
     if(windowsStudio){
       const r=await nativeCommand("status");
       updateNativeSelected(r.deviceId);
       nativeNotice(r.deviceId?
         "Studio native editor running: "+r.deviceId+" · click Connect Studio to view it here":
         "Select an original VST3 processor to launch it on this Windows PC.");
     }
     section.hidden=false;
     if(!info.remotePilotEnabled){
       say("Remote Studio not configured");
       empty.textContent="Launch RAW with RAW_V567_REMOTE_PILOT=1 and a private RAW_V567_TOKEN in the same Mac Terminal. Existing SSH tunnel stays on port 7099.";
       $("rawV569Connect").disabled=true;
       return;
     }
     const s=await call({kind:"status"});
     say(s.ok?"Studio ready · click Connect":"Studio offline · check SSH tunnel");
   }catch{say("Studio setup unavailable");}
 }
 void enable();
})();
