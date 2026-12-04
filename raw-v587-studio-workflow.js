/* RAW V5.87 — clear operator workflow (timeline + demo accounting + export state).
 * No production billing, external endpoint, or fake processed WAV.
 */
"use strict";
(async()=>{
 let info=null;
 try{info=await window.RAWNative?.getRuntimeInfo?.()}catch{return;}
 if(info?.testMode!==true||info?.localApp!==true)return;
 const screen=document.getElementById("plugin");
 if(!screen||!window.RAWNative?.studioV573)return;
 const panel=document.createElement("section");
 panel.id="rawV587StudioWorkflow";
 panel.setAttribute("aria-label","Studio timeline and delivery");
 panel.innerHTML=`
 <div class="raw-v587-title"><strong>STUDIO WORKFLOW</strong><small>Original WAV → Timeline → Test session → Verified master delivery</small></div>
 <div class="raw-v587-grid">
  <div><small>SOURCE TIMELINE</small><strong id="rawV587Region">Choose a source region</strong></div>
  <div><small>SESSION</small><strong id="rawV587Session">Not started</strong></div>
  <div><small>DEMO TOKENS</small><strong id="rawV587Tokens">0.0000</strong></div>
  <div><small>STUDIO EXPORT</small><strong id="rawV587Export">Not available — analog print unverified</strong></div>
 </div>
 <div class="raw-v587-actions">
   <button id="rawV587Timeline" type="button">Open timeline</button>
   <button id="rawV587SourceExport" type="button">Download source WAV region</button>
   <button id="rawV587StudioExport" type="button" disabled title="Requires verified server-side analog WAV capture">Download processed master — not ready</button>
 </div>
 <p class="raw-v587-note" id="rawV587Note" role="status">Source region export uses your own computer. Server-side processed master requires verified captured audio, authorized transfer, and a matching SHA-256 manifest. Test credits are not money.</p>`;
 const head=screen.querySelector(".screen-head");
 if(head)head.insertAdjacentElement("afterend",panel);else screen.prepend(panel);
 const $=id=>panel.querySelector("#"+id);
 const secs=n=>{const t=Number(n);return Number.isFinite(t)&&t>=0?t.toFixed(3)+" s":"—";};
 function updateRegion({start,end}={}){
  if(Number.isFinite(start)&&Number.isFinite(end)&&end>start)
   $("rawV587Region").textContent=secs(start)+" → "+secs(end)+" ("+secs(end-start)+")";
 }
 window.addEventListener("raw-source-region-change",event=>updateRegion(event.detail||{}));
 $("rawV587Timeline").addEventListener("click",()=>{
  const dock=document.getElementById("rawAudioDock");
  if(!dock){$("rawV587Note").textContent="Load an audio file and open the Control Room first.";return;}
  if(typeof window.toggleRawAudioDock==="function"&&dock.classList.contains("collapsed"))
   window.toggleRawAudioDock();
  dock.scrollIntoView({behavior:"smooth",block:"nearest"});
 });
 $("rawV587SourceExport").addEventListener("click",()=>{
  if(typeof window.downloadLocalSourceRegionWav==="function")
   void window.downloadLocalSourceRegionWav();
  else $("rawV587Note").textContent="Source WAV exporter is not ready — choose a WAV file.";
 });
 async function refresh(){
  if(document.hidden||!screen.classList.contains("active"))return;
  try{
   const r=await window.RAWNative.studioV573("status");
   if(!r?.ok)return;
   const s=r.result;
   $("rawV587Session").textContent=String(s.phase||"setup").toUpperCase()+
     " · "+Math.floor(Number(s.elapsedSeconds||0))+" s (DEMO)";
   $("rawV587Tokens").textContent=Number(s.remainingTokens||0).toFixed(4)+" left · "+
     Number(s.spentTokens||0).toFixed(4)+" spent (TEST)";
   // V587 intentionally refuses to enable this button. Neither the GUI
   // pilot nor the existing simulation can attest an analog capture.
   $("rawV587StudioExport").disabled=true;
   $("rawV587Export").textContent="Pending verified analog capture";
  }catch{ $("rawV587Session").textContent="Studio session unavailable"; }
 }
 const poll=setInterval(()=>{void refresh()},2000);
 window.addEventListener("beforeunload",()=>clearInterval(poll),{once:true});
 void refresh();
})();
