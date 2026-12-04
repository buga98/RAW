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
     <div><strong id="rawV578ActiveTitle">RAW · Original VST3 Studio Rack</strong>
     <small id="rawV578ActiveSubtitle">ORIGINAL VENDOR GUI · LOCAL OR REMOTE STUDIO</small></div></div>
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
   <button type="button" id="rawV585Check" class="ghost-btn">Check studio readiness</button>
   <button type="button" id="rawV579DigitalToggle" class="ghost-btn" hidden>Show Digital Demo Rack</button>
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
   <div id="rawV569Empty">Choose a studio processor to view its original vendor editor inside RAW.</div>
   <img id="rawV569Image" alt="Original analog studio device VST3 editor streamed from Windows" draggable="false" hidden>
 </div>
 <div class="raw-v569-foot"><span>ORIGINAL VST3 GUI PILOT · AUDIO ROUTING NOT ACTIVE</span>
   <span>VISUAL CONTROL ONLY — AUDIO ENGINE NOT CONNECTED</span></div>`;
 host.parentElement.insertBefore(section,host);
 // V583 native Windows loading overlay. This belongs to RAW's Electron window;
 // it does not pretend to cover the separately managed original VST3 HWND.
 const loadingOverlay=document.createElement("div");
 loadingOverlay.id="rawV583OpeningOverlay";
 loadingOverlay.hidden=true;
 loadingOverlay.setAttribute("role","status");
 loadingOverlay.setAttribute("aria-live","polite");
 loadingOverlay.innerHTML=`
   <div class="raw-v583-opening-card">
     <span class="raw-v583-spinner" aria-hidden="true"></span>
     <strong id="rawV583OpeningTitle">Opening original VST3 editor</strong>
     <span id="rawV583OpeningDetail">Starting native studio window…</span>
     <small>ORIGINAL VENDOR VST3 · WINDOWS STUDIO</small>
   </div>`;
 document.body.appendChild(loadingOverlay);
 function openingStage(title,detail){
   if(!loadingOverlay.isConnected)document.body.appendChild(loadingOverlay);
   loadingOverlay.hidden=false;
   loadingOverlay.querySelector("#rawV583OpeningTitle").textContent=title;
   loadingOverlay.querySelector("#rawV583OpeningDetail").textContent=detail;
 }
 function closeOpeningStage(){
   loadingOverlay.hidden=true;
   // Remove the full-screen composited surface completely, rather than
   // just toggling [hidden]. A stale Electron GPU frame can otherwise
   // remain visible until the user drags the independent VST3 window.
   loadingOverlay.remove();
 }
 const $=id=>section.querySelector("#"+id);
 const image=$("rawV569Image"),status=$("rawV569Status"),empty=$("rawV569Empty"),viewport=$("rawV572Viewport");
 const led=$("rawV572Led"),fpsLabel=$("rawV572Fps"),latencyLabel=$("rawV572Latency"),resLabel=$("rawV572Resolution"),zoomLabel=$("rawV572Zoom");
 let connected=false,fetching=false,timer=null,dragging=false,dragId=null,focused=false;
 const nativeGroup=$("rawV576Selector"),nativeMessage=$("rawV576NativeMessage");
 let demoRackVisible=false;
 $("rawV579DigitalToggle").addEventListener("click",()=>{
   demoRackVisible=!demoRackVisible;
   screen.classList.toggle("raw-v579-show-virtual",demoRackVisible);
   $("rawV579DigitalToggle").textContent=demoRackVisible?"Hide Digital Demo Rack":"Show Digital Demo Rack";
 });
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
 const deviceLabels=Object.freeze({
   bettermaker:"Bettermaker Mastering Equalizer",
   ngBusComp:"WesAudio ngBusComp",
   ngTubeComp:"WesAudio ngTubeComp"
 });
 async function checkStudioReadiness(){
   if(!windowsStudio||switchingDevice)return;
   const button=$("rawV585Check");
   button.disabled=true;
   try{
     const [inventory,status]=await Promise.all([
       nativeCommand("inventory"),nativeCommand("status")
     ]);
     if(!inventory?.ok||!status?.ok){
       nativeNotice("Studio check failed: "+(inventory?.code||status?.code||"UNAVAILABLE"));
       return;
     }
     const devices=Array.isArray(inventory.devices)?inventory.devices:[];
     const summary=Object.keys(deviceLabels).map(id=>{
       const installed=devices.find(d=>d.id===id)?.originalVst3Installed===true;
       const active=status.deviceId===id;
       return deviceLabels[id]+": "+(installed?"VST3 installed":"VST3 missing")+
         (active?(status.editorReady?" · window ready":status.editorError?" · window error":" · opening"):" · not open");
     });
     nativeNotice(summary.join(" | ")+" · AUDIO ROUTING / HARDWARE NOT VERIFIED");
   }finally{button.disabled=false;}
 }
 $("rawV585Check").addEventListener("click",()=>void checkStudioReadiness());
 let switchingDevice=false,activeDeviceId=null;
 function setDeviceTitle(id){
   activeDeviceId=id||null;
   $("rawV578ActiveTitle").textContent=id?"RAW · "+deviceLabels[id]:"RAW · Original VST3 Studio Rack";
   $("rawV578ActiveSubtitle").textContent=
     "ORIGINAL VST3 · "+(windowsStudio?"WINDOWS STUDIO LOCAL TEST":"REMOTE STUDIO VIEW");
   image.alt=id?"Original "+deviceLabels[id]+" VST3 vendor GUI":"Original studio VST3 vendor GUI";
   updateNativeSelected(id);
 }
 async function selectNativeDevice(id){
   if(!windowsStudio||!deviceLabels[id]||switchingDevice)return;
   switchingDevice=true;
   for(const btn of nativeGroup.querySelectorAll("button"))btn.disabled=true;
   disconnect();
   image.hidden=true;empty.hidden=false;
   empty.textContent="Opening original "+deviceLabels[id]+"…";
   section.classList.add("raw-v581-loading");
   openingStage("Loading "+deviceLabels[id],"Starting original vendor VST3…");
   nativeNotice("Loading original "+deviceLabels[id]+" VST3 editor…");
   try{
     // Let the overlay paint before the external Win32 VST3 host steals focus.
     await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
     await new Promise(resolve=>setTimeout(resolve,140));
     const r=await nativeCommand("switch",id);
     if(!r.ok){
       nativeNotice((r.code||"VST3_UNAVAILABLE")+
         (r.code==="ORIGINAL_VST3_NOT_INSTALLED"?" · Original vendor VST3 missing.":""));
       empty.textContent="Plugin did not open: "+(r.code||"UNKNOWN_ERROR");
       return;
     }
     setDeviceTitle(id);
     openingStage("Preparing "+deviceLabels[id],"Sizing and centering the native plugin window…");
     // Windows: keep the ORIGINAL VST3 in its own professional floating window.
     // No duplicate JPEG renderer/pointer bridge locally. Remote Mac still
     // receives the existing protected original window transport.
     // Poll the trusted native HWND helper. Process spawn != an opened UI.
     let ready=false;
     for(let attempt=0;attempt<60;attempt++){
       const state=await nativeCommand("status");
       if(state.deviceId!==id){break;}
       if(state.editorReady===true){ready=true;break;}
       if(state.editorError){
         nativeNotice("VST3 editor process started, but window setup failed: "+state.editorError+". Original host remains visible.");
         say("VST3 window setup warning");
         return;
       }
       await new Promise(resolve=>setTimeout(resolve,300));
     }
     nativeNotice(ready
       ? "Original "+deviceLabels[id]+" editor is ready in its separate studio window."
       : "Original VST3 host is running, but window setup has not been confirmed. Check Windows Alt+Tab.");
     say(ready?"Floating VST3 ready · "+deviceLabels[id]:"VST3 window readiness not confirmed");
   }finally{
     closeOpeningStage();
     section.classList.remove("raw-v581-loading");
     switchingDevice=false;
     for(const btn of nativeGroup.querySelectorAll("button"))btn.disabled=false;
   }
 }
 nativeGroup.addEventListener("click",e=>{
   const button=e.target.closest("[data-native-device]");
   if(button&&windowsStudio)void selectNativeDevice(button.dataset.nativeDevice);
 });
 $("rawV576Stop").addEventListener("click",async()=>{
   if(!windowsStudio||switchingDevice)return;
   disconnect();
   const r=await nativeCommand("stop");
   if(r.ok){setDeviceTitle(null);image.hidden=true;empty.hidden=false;
     empty.textContent="Choose a processor above to load its original VST3 editor.";
     nativeNotice("Native editor closed · select another studio processor.");}
   else nativeNotice(r.code||"Unable to close native host");
 });
 // One integration point for the Studio Session chain and the native VST3 rack.
 // Allowed device IDs are also checked in the Electron main process.
 window.addEventListener("raw-studio-select-native-device",e=>{
   if(windowsStudio&&deviceLabels[e.detail?.deviceId])
     void selectNativeDevice(e.detail.deviceId);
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
     if(!r.ok){
       say(r.code||"Studio unavailable");led.classList.remove("connected");
       // A just-launched original VST3 may need time to create its native HWND.
       // Keep retrying within the session; do not require a second Connect click.
       return;
     }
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
 window.addEventListener("beforeunload",()=>{disconnect();focusMode(false);closeOpeningStage();});
 async function enable(){
   try{
     const info=await window.RAWNative.getRuntimeInfo();
     if(!info?.testMode||!info?.localApp)return;
     windowsStudio=info.runtimePlatform==="win32"&&info.localStudioNativeEnabled;
     window.rawV578LocalStudio=windowsStudio;
     nativeGroup.hidden=!windowsStudio;
     $("rawV579DigitalToggle").hidden=!windowsStudio;
     screen.classList.toggle("raw-v579-native-layout",windowsStudio);
     section.classList.toggle("raw-v579-floating-mode",windowsStudio);
     // A local Windows native editor does NOT need the remote JPEG service.
     if(info.runtimePlatform==="win32"&&!info.remotePilotEnabled&&!windowsStudio)return;
     if(windowsStudio){
       const r=await nativeCommand("status");
       setDeviceTitle(r.deviceId);
       nativeNotice(r.deviceId?
         "Original "+(deviceLabels[r.deviceId]||r.deviceId)+" is open in its own floating window.":
         "Select Bettermaker, ngBusComp or ngTubeComp to open its original floating VST3 editor.");
     }
     section.hidden=false;
     if(windowsStudio){
       say("Original VST3 editors open in separate floating Windows windows");
       return;
     }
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
