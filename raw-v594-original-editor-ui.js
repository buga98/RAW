/* V594: original vendor VST3 editor launched LOCALLY, not HTML replica.
 * SDK editorhost.exe bundled; actual vendor plugin remains separate licensed installation.
 */
(()=>{
 "use strict";
 if(!window.RAWNative?.originalVst3)return;
 const page=document.getElementById("plugin"),head=page?.querySelector(".screen-head");
 if(!page||!head)return;
 const box=document.createElement("section");
 box.id="rawV594OriginalEditor";
 box.setAttribute("aria-label","Original Bettermaker VST3");
 box.style.cssText="margin:12px 0;padding:16px;border:1px solid #326477;background:#0b1c2a;border-radius:12px;color:#d9eff6;font:14px Segoe UI,Arial";
 const title=document.createElement("strong");
 title.textContent="ORIGINAL BETTERMAKER VST3 · LOKALNI HOST";
 const details=document.createElement("p");
 details.style.cssText="font-size:12px;color:#acbfcc;margin:8px 0";
 details.textContent="RAW uključuje Steinberg VST3 EditorHost. Originalni Bettermaker mora biti službeno instaliran. Ne prenosi se slika sa Studija.";
 const status=document.createElement("div");
 status.setAttribute("role","status");status.style.cssText="margin:8px 0;color:#e6c982";
 const open=document.createElement("button");
 open.type="button";open.textContent="OTVORI ORIGINALNI BETTERMAKER";
 open.style.cssText="padding:10px 15px;border:0;border-radius:8px;background:#1aab98;color:#07151b;font-weight:bold;cursor:pointer";
 const refresh=document.createElement("button");
 refresh.type="button";refresh.textContent="PROVJERI INSTALACIJU";
 refresh.style.cssText="padding:10px 12px;margin-left:10px;border:1px solid #507586;border-radius:8px;background:#152b3c;color:#fff;cursor:pointer";
 box.append(title,details,status,open,refresh);
 head.after(box);
 async function check(){
  try{
   const r=await window.RAWNative.originalVst3("status");
   if(!r?.hostIncluded){status.textContent="VST3 HOST NEDOSTAJE U INSTALACIJI";return;}
   if(!r.vendorPluginInstalled){status.textContent="VST3 HOST SPREMAN · ORIGINALNI BETTERMAKER PLUGIN NIJE INSTALIRAN";return;}
   status.textContent=r.running?"ORIGINALNI EDITOR POKRENUT · PARAMETARSKI BRIDGE JOŠ NIJE SPOJEN":
    "ORIGINALNI BETTERMAKER PRONAĐEN · SPREMAN ZA OTVARANJE";
  }catch{status.textContent="Provjera originalnog VST3 hosta nije dostupna";}
 }
 open.addEventListener("click",async()=>{
  status.textContent="Pokretanje originalnog editora…";
  try{
   const r=await window.RAWNative.originalVst3("open");
   status.textContent=r?.ok?"Originalni editor pokrenut u zasebnom lokalnom prozoru. Hardverska kontrola još nije potvrđena.":
    (r?.code||"Nije moguće otvoriti originalni editor.");
  }catch{status.textContent="Pokretanje editora nije uspjelo";}
 });
 refresh.addEventListener("click",check);
 void check();
})();
