/* RAW V595: manual one-parameter native VST3 calibration for transport pilot.
 * The label (EQ1 Gain/Freq/Q) is chosen by operator; first actual VST3 UI edit
 * establishes the vendor ParamID. Fail closed if normalizedToPlain is incompatible.
 * Never assert physical device control (Studio still only logs V592 commands).
 */
(()=>{
 "use strict";
 if(!window.RAWNative?.onOriginalVst3Edit||!window.RAWNative?.parameterV592)return;
 const page=document.getElementById("plugin"),host=document.getElementById("rawV594OriginalEditor");
 if(!page||!host)return;
 const box=document.createElement("section");box.style.cssText="margin-top:12px;padding:12px;border:1px solid #536e79;border-radius:10px";
 const title=document.createElement("strong");title.textContent="V595 · ORIGINALNI VST3 → WINDOWS STUDIO (TEST)";
 const desc=document.createElement("p");desc.style.cssText="font-size:12px;color:#b1c9d4";
 desc.textContent="Odaberi samo jednu kontrolu. Klikni ARM pa je pomakni u ORIGINALNOM Bettermakeru. RAW će očitati stvarni vendor ParamID i pokušati poslati vrijednost Windows Studiju. Ovo ne upravlja fizičkim uređajem.";
 const sel=document.createElement("select");
 sel.style.cssText="padding:8px;margin-right:8px;border-radius:6px";
 for(const [id,title] of [["eq1Freq","EQ1 FREQ"],["eq1Gain","EQ1 GAIN"],["eq1Q","EQ1 Q"]]){
  const o=document.createElement("option");o.value=id;o.textContent=title;sel.append(o);
 }
 const arm=document.createElement("button");arm.textContent="ARM · UHVATI ORIGINALNI PARAMETAR";
 arm.style.cssText="padding:9px;border-radius:6px;background:#1aab98;border:0;color:#09171b;font-weight:bold;cursor:pointer";
 const stop=document.createElement("button");stop.textContent="STOP";stop.style.cssText="padding:9px;margin-left:8px;border-radius:6px";
 const state=document.createElement("p");state.style.cssText="font-size:12px;color:#eee";state.setAttribute("role","status");
 state.textContent="Nije aktivirano. Za početak otvori originalni Bettermaker.";
 box.append(title,desc,sel,arm,stop,state);host.append(box);
 const range={
  eq1Freq:{min:22,max:475,step:1},
  eq1Gain:{min:-15,max:15,step:.1},
  eq1Q:{min:.2,max:7,step:.1}
 };
 let armed=false,learnedId=null,busy=false,pending=null,seq=0;
 function setState(value){state.textContent=value;}
 function reset(){armed=false;learnedId=null;pending=null;setState("STOP · Nema slanja parametara");}
 arm.addEventListener("click",()=>{
  learnedId=null;pending=null;armed=true;
  setState("ARMED: sad pomakni ODABRANU kontrolu na originalnom Bettermaker VST3 pluginu.");
 });
 stop.addEventListener("click",reset);
 sel.addEventListener("change",reset);
 async function sendLoop(){
  if(busy)return;
  busy=true;
  while(pending&&armed){
   const edit=pending;pending=null;
   const control=sel.value,def=range[control];
   if(edit.plain<def.min-.001||edit.plain>def.max+.001){
    setState("ParamID "+edit.id+": originalni VST3 plain="+edit.plain+
       " je izvan V592 "+control+" raspona. Nije poslano.");
    continue;
   }
   const snap=def.min+Math.round((edit.plain-def.min)/def.step)*def.step;
   if(Math.abs(snap-edit.plain)>def.step/2+.0001){
    setState("ParamID "+edit.id+": nepodržana rezolucija parametra. Nije poslano.");
    continue;
   }
   const value=Number(snap.toFixed(5));const current=++seq;
   setState("Šaljem originalni VST3 ParamID "+edit.id+" · "+control+"="+value+" …");
   let result;
   try{result=await window.RAWNative.parameterV592({
     deviceId:"bettermaker_eq",parameter:control,value,seq:current
   });}catch{result={ok:false,code:"IPC_FAILURE"};}
   if(!armed)break;
   setState(result?.ok
     ?"WINDOWS STUDIO RECEIVED ✓ · "+control+"="+value+" · originalni ParamID "+edit.id+
      " · hardver nije potvrđen"
     :"SLANJE NIJE USPJELO · "+(result?.code||"UNKNOWN")+" · paramId "+edit.id);
  }
  busy=false;
 }
 window.RAWNative.onOriginalVst3Edit(edit=>{
  if(!armed||!Number.isSafeInteger(edit?.id)||!Number.isFinite(edit?.plain))return;
  if(learnedId===null){
   learnedId=edit.id;
   setState("UHVACEN originalni ParamID "+learnedId+" · plain="+edit.plain+
    ". Od sada se šalju samo promjene te kontrole.");
  }
  if(edit.id!==learnedId)return;
  pending=edit;void sendLoop();
 });
})();
