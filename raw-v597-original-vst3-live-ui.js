/* RAW V597: original vendor VST3 controls only. Explicit ARM, all discovered ParamIDs.
 * Coalesced exact normalized values; acknowledgment is RECEIVED, never hardware verified.
 */
(()=>{
"use strict";
if(!window.RAWNative?.onOriginalVst3Parameter||
 !window.RAWNative?.onOriginalVst3Edit||!window.RAWNative?.parameterV597)return;
const host=document.getElementById("rawV594OriginalEditor");if(!host)return;
const legacy=document.querySelector("#rawV594OriginalEditor section");
if(legacy&&legacy.textContent.includes("V595"))legacy.hidden=true;
const box=document.createElement("section");box.style.cssText="margin-top:12px;padding:14px;border:1px solid #278f8c;border-radius:10px";
const title=document.createElement("strong");title.textContent="V598 · ORIGINALNI BETTERMAKER → WINDOWS STUDIO";
const desc=document.createElement("p");desc.style.cssText="font-size:12px;color:#bad2dc";
desc.textContent="Izvorni VST3 parametri → Studio VST3 kontroler; vraćamo očitanu vrijednost i originalni Bettermaker prikaz. USB hardver još nije potvrđen.";
const arm=document.createElement("button");arm.textContent="POKRENI PRIJENOS ORIGINALNIH PARAMETARA";
arm.style.cssText="background:#1aab98;border:0;border-radius:6px;padding:10px;color:#061a1a;font-weight:700;cursor:pointer";
const stop=document.createElement("button");stop.textContent="ZAUSTAVI";stop.style.cssText="margin-left:8px;padding:10px";
const status=document.createElement("p");status.setAttribute("role","status");status.textContent="Prijenos nije aktiviran.";
const known=new Set(),pending=new Map();let armed=false,busy=false,sequence=0,received=0,pluginApplied=0,lastReadback=null,lastDisplay=null,lastProblem="";
function refresh(){status.textContent=(armed?"AKTIVAN":"ZAUSTAVLJEN")+
 " · poznatih VST3 parametara: "+known.size+
 " · Studio primio: "+received+" · VST3 primijenio: "+pluginApplied+" · readback: "+(lastReadback??"—")+" · na čekanju: "+pending.size+
 " · prikaz: "+(lastDisplay??"—")+" · fizički uređaj NIJE potvrđen"+(lastProblem?" · GREŠKA: "+lastProblem:"");}
arm.addEventListener("click",()=>{armed=true;refresh();});
stop.addEventListener("click",()=>{armed=false;pending.clear();refresh();});
box.append(title,desc,arm,stop,status);host.append(box);
window.RAWNative.onOriginalVst3Parameter(p=>{
 if(Number.isSafeInteger(p?.id)&&p.id>=0&&p.id<=0xFFFFFFFF){
  known.add(p.id);refresh();
 }
});
async function send(){
 if(busy)return;busy=true;
 try{
  while(armed&&pending.size){
   const [id,value]=pending.entries().next().value;
   pending.delete(id);
   const result=await window.RAWNative.parameterV597({
     id,normalized:value,seq:++sequence,source:"original-bettermaker-vst3"
   });
   if(result?.received===true&&result?.id===id&&result?.normalized===value){
    received++;
    if(result.pluginApplied===true){
      pluginApplied++;lastReadback=result.pluginReadbackNormalized;
      lastDisplay=result.pluginVendorDisplay;
      lastProblem=result.pluginMatchesRequested?"":"STUDIO_READBACK_MISMATCH ParamID="+id;
    }else{
      lastProblem=result.code||"STUDIO_RECEIVED_BUT_NOT_APPLIED";
    }
    refresh();
   }
   else{
     lastReadback=result?.pluginReadbackNormalized??lastReadback;
     lastDisplay=result?.pluginVendorDisplay??lastDisplay;
     lastProblem="ParamID "+id+" · "+(result?.code||"NO_ACK");
     refresh();
   }
  }
 }catch(e){status.textContent="Greška prijenosa: "+String(e.message||"UNKNOWN").slice(0,100);}
 finally{busy=false;if(armed&&pending.size)void send();}
}
window.RAWNative.onOriginalVst3Edit(e=>{
 if(!armed||!known.has(e?.id)||!Number.isFinite(e.normalized)||
   e.normalized<0||e.normalized>1)return;
 // Bound memory if a vendor controller floods distinct IDs.
 if(!pending.has(e.id)&&pending.size>=256)pending.delete(pending.keys().next().value);
 pending.set(e.id,e.normalized);
 void send();
});
})();
