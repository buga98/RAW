/* RAW V605: user-facing Bettermaker controls live INSIDE the real Control Room.
 * Existing Account, Upload, Patch Chain, Sessions and other RAW screens stay intact.
 * V598/V602 transport remains authoritative; this view only invokes its buttons.
 */
(()=>{
"use strict";
if(!window.RAWNative?.originalVst3||!window.RAWNative?.parameterV597)return;
const page=document.getElementById("plugin");
const header=page?.querySelector(".screen-head");
const bridge=document.getElementById("rawV594OriginalEditor");
if(!page||!header||!bridge)return;
const buttons=Array.from(bridge.querySelectorAll("button"));
const arm=buttons.find(b=>(b.textContent||"").includes("POKRENI PRIJENOS ORIGINALNIH PARAMETARA"));
const disarm=buttons.find(b=>b.textContent?.trim()==="ZAUSTAVI");
const bridgeStatus=Array.from(bridge.querySelectorAll('[role="status"]')).at(-1);
if(!arm||!disarm)return;
// Hide only the legacy diagnostics panel. Keep its event listeners and transfer
// code alive, so the proven native VST3 protocol is not changed.
bridge.hidden=true;
bridge.style.display="none";
const card=document.createElement("section");
card.id="rawV605BettermakerControl";
card.setAttribute("aria-label","Bettermaker remote control");
card.style.cssText="margin:12px 0;padding:16px;border:1px solid #326477;background:#0b1c2a;border-radius:12px;color:#d9eff6;font:14px Segoe UI,Arial";
const heading=document.createElement("div");
heading.textContent="BETTERMAKER";
heading.style.cssText="font-weight:800;letter-spacing:1px;margin-bottom:12px";
const open=document.createElement("button");
open.type="button";open.textContent="Pokreni Bettermaker";
open.style.cssText="padding:12px 18px;border:0;border-radius:8px;background:#1aab98;color:#07151b;font-weight:800;cursor:pointer";
const stop=document.createElement("button");
stop.type="button";stop.textContent="Zaustavi prijenos";
stop.style.cssText="padding:12px 16px;margin-left:10px;border:1px solid #507586;border-radius:8px;background:#152b3c;color:#fff;cursor:pointer";
const status=document.createElement("div");
status.setAttribute("role","status");status.setAttribute("aria-live","polite");
status.style.cssText="margin-top:12px;color:#c6dee8";
status.textContent="Spremno · otvori Bettermaker";
const note=document.createElement("div");
note.textContent="Izvorni VST3 plugin otvara se u zasebnom prozoru. Prijenos se aktivira automatski.";
note.style.cssText="font-size:12px;color:#9eb9c6;margin-top:8px";
card.append(heading,open,stop,status,note);
header.after(card);
let active=false,opening=false,error="";
function refresh(){
 const message=bridgeStatus?.textContent||"";
 if(error){status.textContent=error;return;}
 if(/GREŠKA:|Greška prijenosa:|NO_ACK|READBACK_MISMATCH/.test(message)){
  status.textContent="Problem pri prijenosu · provjeri Studio";return;
 }
 if(!active){status.textContent="Prijenos zaustavljen";return;}
 status.textContent=/VST3 primijenio: [1-9]/.test(message)
  ?"Prijenos aktivan · promjene potvrđene u Studiu"
  :"Prijenos aktivan · upravljaj Bettermakerom";
}
open.addEventListener("click",async()=>{
 if(opening)return;
 opening=true;open.disabled=true;error="";
 status.textContent="Otvaram originalni Bettermaker…";
 try{
  const result=await window.RAWNative.originalVst3("open");
  if(!result?.ok){
   disarm.click();active=false;
   error="Otvaranje nije uspjelo: "+String(result?.code||"Provjeri instalaciju");
   refresh();return;
  }
  arm.click();active=true;refresh();
 }catch{
  disarm.click();active=false;error="Nije moguće otvoriti Bettermaker";refresh();
 }finally{opening=false;open.disabled=false;}
});
stop.addEventListener("click",()=>{disarm.click();active=false;error="";refresh();});
if(bridgeStatus&&typeof MutationObserver==="function")
 new MutationObserver(refresh).observe(bridgeStatus,{childList:true,characterData:true,subtree:true});
})();
