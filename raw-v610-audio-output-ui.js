/* RAW V610 — client playback device setup and safe local test signal.
 * No recording permissions, microphone access, studio reservation or hardware control.
 * Output selection only affects RAW's dedicated V610 preview element.
 */
"use strict";
(()=>{
 const nav=document.querySelector(".sidebar .nav");
 const main=document.querySelector("main.main");
 if(!nav||!main||!window.goTo)return;
 const page=document.createElement("section");
 page.id="audio-settings";page.className="screen raw-v610-settings";
 page.innerHTML=`
 <div class="screen-head"><div><h2>Postavke zvuka</h2>
  <p class="sub">Odaberi gdje ćeš slušati obrađenu pjesmu. Naša studijska zvučna kartica podešava se odvojeno.</p></div></div>
 <div class="raw-v610-panel">
  <h3>Izlaz za preslušavanje</h3>
  <label for="rawV610Outputs">Audio izlaz</label>
  <select id="rawV610Outputs" aria-label="Audio izlaz"><option value="">Zadani izlaz sustava</option></select>
  <div class="raw-v610-row">
   <button id="rawV610Refresh" type="button" class="ghost-btn">Osvježi uređaje</button>
   <button id="rawV610Choose" type="button" class="ghost-btn" hidden>Odaberi drugi izlaz…</button>
  </div>
  <p id="rawV610OutputStatus" role="status" aria-live="polite">Provjeravam dostupne izlaze…</p>
  <div class="raw-v610-row">
   <button id="rawV610Test" class="primary" type="button">▶ Testiraj zvuk (kratki ton)</button>
   <button id="rawV610Stop" class="ghost-btn" type="button">Zaustavi test</button>
  </div>
  <p class="raw-v610-help">Testni ton je tih i generira se lokalno, bez prijenosa na VPS ili Bettermaker. Počni s utišanom opremom. RAW ne traži mikrofon jer je korisniku za slušanje potreban samo izlaz.</p>
 </div>
 <div class="raw-v610-panel">
  <h3>Live mastering</h3>
  <p>Za budući live stream RAW će koristiti isti izlaz. Stvarni analogni signal dolazi s Windows Studija; lokalni testni ton nije obrađeni master.</p>
  <div class="raw-v610-row">
   <button id="rawV610LiveStart" type="button" class="primary" disabled>▶ Pokreni live preslušavanje</button>
   <button id="rawV610LiveStop" type="button" class="ghost-btn" disabled>Zaustavi live</button>
  </div>
  <p id="rawV610LiveStatus" role="status" aria-live="polite">Live monitoring nije povezan s fizičkim audio povratom.</p>
 </div>`;
 main.append(page);
 const tab=document.createElement("button");tab.type="button";tab.className="tab";tab.dataset.screen="audio-settings";
 tab.innerHTML='<span class="nav-icon" aria-hidden="true">♫</span><span class="nav-text">Postavke zvuka</span>';
 const dev=nav.querySelector('.tab[data-screen="developer"]');
 if(dev)nav.insertBefore(tab,dev);else nav.append(tab);
 tab.addEventListener("click",()=>window.goTo("audio-settings"));
 const $=id=>page.querySelector("#"+id);
 const select=$("rawV610Outputs"),outputStatus=$("rawV610OutputStatus");
 const media=document.createElement("audio");media.id="rawV610PreviewOutput";
 media.autoplay=false;media.controls=false;media.hidden=true;media.setAttribute("aria-label","RAW live monitor audio");
 document.body.append(media);
 let chosen="",devices=[],test=null,live=null,gen=0;
 const settings=window.RAWAudioOutputV610=Object.freeze({
  audioElement:media,
  getOutputId:()=>chosen,
  stopTest:()=>stopTest(),
  attachLiveStream:async stream=>{
   if(!(stream instanceof MediaStream))throw Error("INVALID_MEDIA_STREAM");
   stopTest();
   media.pause();media.srcObject=stream;
   await route();
   await media.play();
   return true;
  },
  stopLive:()=>{media.pause();media.srcObject=null;}
 });
 function note(msg){outputStatus.textContent=msg;}
 async function route(){
   if(typeof media.setSinkId!=="function"){
     if(chosen)throw Error("Odabir zasebnog izlaza nije podržan. Koristi zadani izlaz sustava.");
     return;
   }
   await media.setSinkId(chosen);
 }
 async function refresh(){
   const seq=++gen;
   if(!navigator.mediaDevices?.enumerateDevices){
     select.replaceChildren(new Option("Zadani izlaz sustava",""));
     select.value="";chosen="";note("Popis uređaja nije dostupan. Koristi se zadani izlaz sustava.");
     return;
   }
   try{
     const found=await navigator.mediaDevices.enumerateDevices();
     if(seq!==gen)return;
     devices=found.filter(d=>d.kind==="audiooutput"&&d.deviceId&&d.deviceId!=="default"&&d.deviceId!=="communications");
     const previous=chosen;
     select.replaceChildren(new Option("Zadani izlaz sustava",""));
     devices.forEach((d,i)=>select.append(new Option(d.label||"Audio izlaz "+(i+1),d.deviceId)));
     if(previous&&devices.some(d=>d.deviceId===previous))select.value=previous;
     else{chosen="";select.value="";if(previous){try{await route()}catch{}}}
     note(devices.length?"Pronađeno izlaza: "+devices.length+". Odaberi uređaj i testiraj zvuk.":"Prikazan je samo zadani izlaz. Možda je potrebno dopustiti odabir u sustavu.");
   }catch{note("Ne mogu pročitati popis audio uređaja. Koristi zadani izlaz sustava.");}
 }
 select.addEventListener("change",async()=>{
   const old=chosen,next=select.value;
   if(next&&!devices.some(d=>d.deviceId===next)){
     select.value=old;return;
   }
   chosen=next;
   try{await route();note(next?"Izlaz odabran. Pokreni testni ton.":"Koristi se zadani izlaz sustava.");}
   catch(e){chosen=old;select.value=old;note("Ne mogu promijeniti izlaz: "+String(e.message).slice(0,160));}
 });
 $("rawV610Refresh").addEventListener("click",()=>void refresh());
 const choose=$("rawV610Choose");
 choose.hidden=typeof navigator.mediaDevices?.selectAudioOutput!=="function";
 choose.addEventListener("click",async()=>{
   if(!navigator.mediaDevices?.selectAudioOutput)return;
   try{
     const d=await navigator.mediaDevices.selectAudioOutput();
     await refresh();
     if(!devices.some(x=>x.deviceId===d.deviceId)&&d.deviceId){
       devices.push(d);select.append(new Option(d.label||"Odabrani izlaz",d.deviceId));
     }
     select.value=d.deviceId;select.dispatchEvent(new Event("change"));
   }catch{note("Odabir izlaza nije završen ili nije dopušten.");}
 });
 function stopTest(){
   if(!test)return;
   const t=test;test=null;
   clearTimeout(t.timeout);
   try{t.osc.stop()}catch{}
   try{t.osc.disconnect();t.gain.disconnect();t.dest.disconnect()}catch{}
   media.pause();media.srcObject=null;
   void t.ctx.close().catch(()=>{});
 }
 $("rawV610Test").addEventListener("click",async()=>{
   stopTest();
   if(live){note("Zaustavi live monitoring prije lokalnog testnog tona.");return;}
   const Ctx=window.AudioContext||window.webkitAudioContext;
   if(!Ctx){note("Web Audio nije podržan u ovoj verziji.");return;}
   let ctx;
   try{
     ctx=new Ctx();
     const osc=ctx.createOscillator(),gain=ctx.createGain(),dest=ctx.createMediaStreamDestination();
     osc.frequency.value=440;osc.type="sine";
     // -34 dBFS peak approximately, with short ramps to avoid clicks.
     const now=ctx.currentTime;
     gain.gain.setValueAtTime(0.00001,now);
     gain.gain.linearRampToValueAtTime(0.02,now+0.07);
     gain.gain.setValueAtTime(0.02,now+0.9);
     gain.gain.linearRampToValueAtTime(0.00001,now+1.1);
     osc.connect(gain);gain.connect(dest);
     media.srcObject=dest.stream;
     await route();await ctx.resume();
     await media.play();osc.start();
     const timeout=setTimeout(()=>{stopTest();note("Testni ton završen.");},1300);
     test={ctx,osc,gain,dest,timeout};
     note("Svira tihi testni ton na odabranom izlazu.");
   }catch(e){
     try{await ctx?.close()}catch{}
     media.pause();media.srcObject=null;
     note("Test zvuka nije uspio: "+String(e.message).slice(0,140));
   }
 });
 $("rawV610Stop").addEventListener("click",()=>{stopTest();note("Test zaustavljen.");});
 async function initLive(){
   let info=null;
   try{info=await window.RAWNative?.getRuntimeInfo?.()}catch{}
   if(!info?.liveV610Enabled||!window.RAWNative?.liveV610){
     $("rawV610LiveStatus").textContent="Povratni analogni stream još nije aktiviran: treba Windows ASIO capture i autentificirani WebRTC gateway.";
     return;
   }
   $("rawV610LiveStart").disabled=false;
   $("rawV610LiveStatus").textContent="Testni WebRTC signalni kanal je konfiguriran. Analogni capture mora biti zasebno potvrđen.";
 }
 $("rawV610LiveStart").addEventListener("click",async()=>{
   if(live)return;
   const ctor=window.RAWLiveMonitorV610;
   if(!ctor){$("rawV610LiveStatus").textContent="WebRTC prijemnik nije dostupan.";return;}
   $("rawV610LiveStart").disabled=true;
   $("rawV610LiveStatus").textContent="Povezivanje s udaljenim audio izvorom…";
   try{
     live=await ctor.start({
       negotiate:offer=>window.RAWNative.liveV610(offer),
       audioElement:media,
       setOutput:route,
       onStatus:message=>{$("rawV610LiveStatus").textContent=message;}
     });
     $("rawV610LiveStop").disabled=false;
   }catch(e){live=null;$("rawV610LiveStart").disabled=false;
     $("rawV610LiveStatus").textContent="Live nije dostupan: "+String(e.message).slice(0,120);}
 });
 $("rawV610LiveStop").addEventListener("click",()=>{
   live?.stop();live=null;settings.stopLive();
   $("rawV610LiveStop").disabled=true;$("rawV610LiveStart").disabled=false;
   $("rawV610LiveStatus").textContent="Live monitoring zaustavljen.";
 });
 navigator.mediaDevices?.addEventListener?.("devicechange",()=>void refresh());
 window.addEventListener("beforeunload",()=>{stopTest();live?.stop();});
 void refresh();void initLive();
})();
