/* V592 local-first control transport. Renderer only emits vetted values.
 * No frame capture. No screenshot viewer. No direct network from renderer.
 */
(()=>{"use strict";
 if(!window.RAWNative?.getRuntimeInfo||!window.RAWNative?.parameterV592)return;
 let active=false,seq=0,busy=false,pending=null;
 let indicator=null;
 function show(message,ok=false){
  if(!indicator){
   indicator=document.createElement("div");
   indicator.id="rawV592ParameterStatus";
   indicator.setAttribute("role","status");
   indicator.style.cssText="position:fixed;right:16px;bottom:15px;z-index:3000;border:1px solid #37576b;border-radius:8px;padding:8px 12px;background:#0b1c2a;color:#c6e0e9;font:12px Segoe UI,Arial;pointer-events:none;max-width:330px";
   document.body.append(indicator);
  }
  indicator.style.borderColor=ok?"#3cba9e":"#987246";
  indicator.textContent="RAW V5.92 · "+message;
 }
 async function drain(){
  if(busy||!pending)return;
  busy=true;
  const command=pending;pending=null;
  try{
   const result=await window.RAWNative.parameterV592(command);
   if(result?.ok&&result?.verified)show(command.parameter+" "+result.value+" · HARDWARE READBACK VERIFIED",true);
   else if(result?.ok&&result?.received)show(command.parameter+" "+result.value+" · RECEIVED ON WINDOWS (VST3 PENDING)",true);
   else show((result?.code||"NOT_RECEIVED")+" · local preview only",false);
  }catch{show("STUDIO UNREACHABLE · local preview only",false);}
  busy=false;
  if(pending)void drain();
 }
 window.RAWNative.getRuntimeInfo().then(info=>{
  if(info?.parameterV592Enabled!==true)return;
  active=true;window.RAWV592ParameterPilotActive=true;
  show("DATA ONLY · local Bettermaker ready; studio receiver pending");
 }).catch(()=>{});
 window.addEventListener("raw-v592-local-parameter",event=>{
  if(!active)return;
  const d=event.detail;
  if(d?.deviceId!=="bettermaker_eq"||!["eq1Gain","eq1Freq","eq1Q"].includes(d.parameter)||
    typeof d.value!=="number"||!Number.isFinite(d.value))return;
  pending={deviceId:d.deviceId,parameter:d.parameter,value:d.value,seq:++seq};
  show("local "+d.parameter+" "+d.value+" · awaiting studio",false);
  void drain();
 });
})();
