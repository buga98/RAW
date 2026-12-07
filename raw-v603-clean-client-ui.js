/* RAW V603 client-only, minimal original Bettermaker transport surface.
 * Keeps the V598 native VST3 transport implementation unchanged.
 */
(()=>{
"use strict";
if(!window.RAWNative?.originalVst3||!window.RAWNative?.parameterV597)return;
const root=document.createElement("main");
root.id="rawV603Client";
root.setAttribute("aria-label","RAW Bettermaker Remote");
root.style.cssText="position:fixed;inset:0;z-index:2147483640;overflow:auto;background:radial-gradient(ellipse at 30% 0%,#14324a 0%,#081420 53%,#06101a 100%);color:#eaf5fa;font:15px/1.5 Segoe UI,Arial,sans-serif;display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box";
const panel=document.createElement("div");
panel.style.cssText="width:min(580px,100%);background:rgba(13,31,45,.95);border:1px solid #33586c;border-radius:20px;box-shadow:0 20px 70px #0009;padding:30px;box-sizing:border-box";
const logo=document.createElement("div");logo.textContent="RAW · STUDIO";logo.style.cssText="color:#6be0d1;letter-spacing:3px;font-size:13px;font-weight:800";
const h=document.createElement("h1");h.textContent="Original Bettermaker";h.style.cssText="font-size:30px;line-height:1.2;margin:14px 0 6px";
const sub=document.createElement("p");sub.textContent="Udaljeno upravljanje originalnim VST3 kontrolama";sub.style.cssText="margin:0 0 26px;color:#a6c1ce";
const open=document.createElement("button");open.textContent="Pokreni Bettermaker";open.style.cssText="width:100%;padding:16px;border:0;border-radius:10px;background:#1cbba8;color:#052126;font-size:16px;font-weight:800;cursor:pointer";
const controls=document.createElement("div");controls.style.cssText="display:flex;gap:12px;margin-top:12px";
const stop=document.createElement("button");stop.textContent="Zaustavi prijenos";stop.style.cssText="width:100%;padding:13px;border:1px solid #527083;background:#1a2935;border-radius:9px;color:#eaf5fa;font-weight:700;cursor:pointer";
controls.append(stop);
const state=document.createElement("div");state.setAttribute("role","status");state.setAttribute("aria-live","polite");state.style.cssText="margin-top:20px;padding:13px 15px;border-radius:9px;background:#10293a;border:1px solid #294759;color:#d4edf2";
state.textContent="Spremno · pokreni Bettermaker";
const helper=document.createElement("p");helper.textContent="Jednim klikom otvaraš originalni Bettermaker i automatski uključuješ upravljanje. Za prekid koristi Zaustavi prijenos.";helper.style.cssText="font-size:13px;color:#99b2bf;margin:14px 0 0";
panel.append(logo,h,sub,open,controls,state,helper);root.append(panel);document.body.append(root);
const original=document.getElementById("rawV594OriginalEditor");
const originalButtons=original?.querySelectorAll("button")||[];
const transport=Array.from(originalButtons).find(b=>/POKRENI PRIJENOS ORIGINALNIH PARAMETARA/.test(b.textContent||""));
const transportStop=Array.from(originalButtons).find(b=>b.textContent?.trim()==="ZAUSTAVI");
const transportState=original?.querySelector('section[style*="margin-top: 12px"] [role="status"]')||
 Array.from(original?.querySelectorAll('[role="status"]')||[]).at(-1);
let active=false,opening=false;
function refresh(){
 const message=transportState?.textContent||"";
 if(/GREŠKA:|Greška prijenosa:|NO_ACK|READBACK_MISMATCH/.test(message)){
  state.textContent="Provjeri vezu sa Studiom · "+message.slice(-170);
  state.style.borderColor="#cc7967";return;
 }
 state.style.borderColor="#294759";
 state.textContent=active
  ? (/VST3 primijenio: [1-9]/.test(message)?"Prijenos aktivan · promjene potvrđene u Studiu":"Prijenos aktivan · spremno za upravljanje")
  :"Prijenos zaustavljen";
}
open.addEventListener("click",async()=>{
 if(opening)return;opening=true;open.disabled=true;state.textContent="Otvaram originalni Bettermaker…";
 try{
  const result=await window.RAWNative.originalVst3("open");
  if(!result?.ok){
   transportStop?.click();active=false;
   state.textContent="Bettermaker nije otvoren: "+String(result?.code||"Provjeri instalaciju");
   return;
  }
  if(!transport){
   active=false;state.textContent="Bettermaker je otvoren, ali modul prijenosa nije dostupan";
   return;
  }
  // Arm the existing, proven V598/V602 original-VST3 transport immediately.
  // Never claim that Studio applied a parameter before the first acknowledged edit.
  transport.click();active=true;refresh();
 }catch{transportStop?.click();active=false;state.textContent="Nije moguće otvoriti Bettermaker";}
 finally{opening=false;open.disabled=false;}
});
stop.addEventListener("click",()=>{
 transportStop?.click();active=false;refresh();
});
if(transportState&&typeof MutationObserver==="function"){
 new MutationObserver(refresh).observe(transportState,{childList:true,characterData:true,subtree:true});
}
})();
