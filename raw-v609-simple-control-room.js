/* RAW V609 — simplified customer journey. Presentation-only.
 * Preserves all existing control, lease, upload and developer internals.
 * Never claims studio available or processed audio where unverified.
 */
"use strict";
(()=>{
 const nav=document.querySelector(".sidebar .nav");
 const main=document.querySelector("main.main");
 if(!nav||!main||!window.goTo)return;
 document.body.classList.add("raw-v609-simple");
 const tab=id=>nav.querySelector('.tab[data-screen="'+id+'"]');
 const relabel=(id,icon,label)=>{
   const el=tab(id);if(!el)return;
   const symbol=el.querySelector(".nav-icon"),text=el.querySelector(".nav-text");
   if(symbol)symbol.textContent=icon;
   if(text)text.textContent=label;
 };
 relabel("account","◎","Račun");
 relabel("devices","🔌","02 · Patch Chain");
 relabel("upload","♫","03 · Pjesma");
 relabel("plugin","🎛","04 · Mastering");
 // Keep all old screens, navigation and handlers intact; hide nonessential
 // history and project tabs only in user mode. Dev tools remain guarded by
 // the existing verified developer access mechanism.
 for(const id of ["sessions","projects"]){
   const el=tab(id);if(el){el.hidden=true;el.classList.add("raw-v609-secondary-tab");}
 }
 const studio=document.createElement("section");
 studio.id="studio";studio.className="screen raw-v609-studio";
 studio.setAttribute("aria-label","RAW Studio");
 studio.innerHTML=`
 <div class="screen-head">
   <div><h2>Studio</h2><p class="sub">Jedan studio. Jedan korisnik. Jednostavan mastering.</p></div>
 </div>
 <div class="raw-v609-card">
  <div class="raw-v609-kicker">01 · DOSTUPNOST STUDIJA</div>
  <h3 id="rawV609Availability">Dostupnost nije potvrđena</h3>
  <p>Trenutačna pilot aplikacija još nema provjerenu produkcijsku provjeru zauzetosti povezanu s ovim prikazom. RAW neće prikazati „Slobodno” bez potvrde studijskog servisa.</p>
  <button type="button" class="primary" id="rawV609OpenChain">Pripremi Patch Chain (pilot)</button>
  <p class="raw-v609-note">Ovaj gumb samo otvara pripremu lanca. Ne rezervira fizički studio i ne pokreće naplatu.</p>
 </div>`;
 const login=document.getElementById("login");
 if(login)login.after(studio);else main.prepend(studio);
 studio.querySelector("#rawV609OpenChain").addEventListener("click",()=>window.goTo("devices"));
 const studioTab=document.createElement("button");
 studioTab.type="button";studioTab.className="tab";studioTab.dataset.screen="studio";
 studioTab.innerHTML='<span class="nav-icon" aria-hidden="true">◉</span><span class="nav-text">01 · Studio</span>';
 const devicesTab=tab("devices");
 if(devicesTab)nav.insertBefore(studioTab,devicesTab);
 else nav.append(studioTab);
 const uploadTab=tab("upload");
 if(uploadTab&&devicesTab)devicesTab.after(uploadTab);
 // Put workflow tabs in the same visual order as the actual user journey.
 const pluginTab=tab("plugin");
 if(pluginTab&&uploadTab)uploadTab.after(pluginTab);
 // Original goTo owns auth checks and active navigation. Add this tab to
 // its normal button event path; preserve its original guards.
 studioTab.addEventListener("click",()=>window.goTo("studio"));
 const devices=document.getElementById("devices"),upload=document.getElementById("upload");
 const plugin=document.getElementById("plugin");
 if(devices){
   const sub=devices.querySelector(".screen-head .sub");
   if(sub)sub.textContent="Odaberi uređaje u analognom lancu. Fizičko usmjeravanje još je u testiranju.";
   const actions=devices.querySelector(".patch-actions");
   if(actions&&!document.getElementById("rawV609ChainToTrack")){
     const btn=document.createElement("button");btn.type="button";btn.id="rawV609ChainToTrack";
     btn.className="primary";btn.textContent="Dalje · odaberi pjesmu";
     btn.addEventListener("click",()=>window.goTo("upload"));
     actions.append(btn);
   }
 }
 if(upload){
   const h=upload.querySelector(".screen-head h2");
   if(h)h.textContent="Pjesma";
   const sub=upload.querySelector(".screen-head .sub");
   if(sub)sub.textContent="Odaberi pjesmu za obradu. Prijenos u Windows Studio zahtijeva aktivan privatni audio pilot.";
   const next=upload.querySelector(".actions button.primary");
   if(next){next.textContent="Dalje · Mastering";next.removeAttribute("onclick");
     next.addEventListener("click",()=>window.goTo("plugin"));}
 }
 if(plugin){
   const head=plugin.querySelector(".screen-head h2");
   if(head)head.textContent="Mastering";
   const sub=plugin.querySelector(".screen-head .sub");
   if(sub)sub.textContent="Otvori originalni Bettermaker i upravljaj fizičkim uređajem.";
   const result=document.createElement("section");
   result.id="rawV609Result";result.className="raw-v609-card";
   result.innerHTML=`
   <div class="raw-v609-kicker">05 · PRESLUŠAVANJE I EXPORT</div>
   <h3>Master</h3>
   <p>Live analogno preslušavanje i povrat obrađenog WAV-a još nisu integrirani. Export će biti dostupan tek nakon potvrđenog snimanja fizičkog analognog signala.</p>
   <div class="raw-v609-actions">
      <button type="button" disabled title="Live audio engine još nije spreman">▶ Live Listen — uskoro</button>
      <button type="button" disabled title="Nema potvrđenog obrađenog WAV-a">Export Master — uskoro</button>
   </div>`;
   plugin.append(result);
 }
 // Remove misleading demo-only controls from the CUSTOMER view without
 // destroying underlying transport handlers or the official developer screen.
 // These panels contain simulated tokens, studio bookings or export claims.
 const hiddenIds=["rawV573StudioFlow","rawV587StudioWorkflow"];
 for(const id of hiddenIds){
   const p=document.getElementById(id);
   if(p)p.classList.add("raw-v609-legacy-panel");
 }
 // Existing async panels are injected earlier, but also shield late renders.
 // Developer remains accessible through the original verified account gate.
 const info=document.createElement("p");info.className="raw-v609-footnote";
 info.textContent="RAW Pilot · kontrola uređaja radi · analogni audio i naplata još nisu produkcijski dostupni";
 studio.append(info);
})();
