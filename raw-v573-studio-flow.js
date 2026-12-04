/* RAW V5.73 Studio Session — coherent local-test workflow for three studio devices.
 * Real hardware is never simulated as verified. No real money is charged.
 */
"use strict";
(()=>{
 const screen=document.getElementById("plugin");
 if(!screen||!window.RAWNative?.studioV573)return;
 const panel=document.createElement("section");
 panel.id="rawV573StudioFlow";panel.className="raw-v573-flow";panel.hidden=true;
 panel.innerHTML=`
 <div class="raw-v573-header">
   <div><span class="raw-v573-overline">RAW STUDIO / EARLY ACCESS</span>
   <h3>One session. Your analog chain.</h3>
   <p>Choose processors, prepare a chain, reserve a studio slot and test metered credits.</p></div>
   <span class="raw-v573-sandbox">LOCAL TEST · NO REAL CHARGES</span>
 </div>
 <div class="raw-v573-quicknav">
   <button id="rawV573Upload" type="button">01 Upload source WAV</button>
   <button id="rawV573Hardware" type="button">02 Open original VST3 control</button>
   <button id="rawV573Inventory" type="button">Scan studio VST3 plugins</button>
   <span>03 Reserve · 04 Start · 05 Monitor tokens</span>
 </div>
 <div class="raw-v573-steps" aria-label="Studio session stages">
   <span data-stage="setup">01 · BUILD CHAIN</span>
   <span data-stage="reserved">02 · RESERVE</span>
   <span data-stage="running">03 · RUN SESSION</span>
   <span data-stage="ended">04 · REVIEW</span>
 </div>
 <div class="raw-v573-readiness" aria-label="Studio engine readiness">
   <div><b>Native VST3 control</b><span>Original vendor GUI pilot · hardware communication not verified</span></div>
   <div><b>ngBusComp + ngTubeComp</b><span id="rawV573WesStatus">Plugin inventory not yet checked</span></div>
   <div><b>Analog I/O</b><span>Interface and physical channel routing unverified</span></div>
   <div><b>Analog WAV print</b><span>Not yet implemented · cannot export processed audio</span></div>
 </div>
 <div class="raw-v573-mode" role="group" aria-label="Studio test mode">
   <button type="button" class="raw-v573-modebtn selected" data-mode="simulation">3-Device Demo</button>
   <button type="button" class="raw-v573-modebtn" data-mode="hardware-pilot">Real Bettermaker Pilot</button>
   <small id="rawV573ModeDesc">Demo chain, no physical signal or real charges</small>
 </div>
 <div class="raw-v573-layout">
   <div class="raw-v573-main">
     <div class="raw-v573-sectiontitle"><strong>Available studio processors</strong><small>Choose the order of your analog rack</small></div>
     <div id="rawV573Catalogue" class="raw-v573-devices"></div>
     <div class="raw-v573-sectiontitle"><strong>Your processing chain</strong><small>Move selected devices up or down</small></div>
     <div id="rawV573Chain" class="raw-v573-chain"></div>
     <p id="rawV573Warning" class="raw-v573-warning" role="note">Test mode · No analog audio routing active</p>
   </div>
   <aside class="raw-v573-side">
     <div class="raw-v573-wallet-label">DEMO WALLET <span>1 token = 1 € · simulation</span></div>
     <div class="raw-v573-balance"><strong id="rawV573Balance">0.00</strong><span>tokens left</span></div>
     <div class="raw-v573-statrow"><span>Estimated rate</span><strong id="rawV573Rate">0.00 / h</strong></div>
     <div class="raw-v573-statrow"><span>Session elapsed</span><strong id="rawV573Elapsed">00:00</strong></div>
     <div class="raw-v573-statrow"><span>Demo tokens spent</span><strong id="rawV573Spent">0.0000</strong></div>
     <div class="raw-v573-statrow"><span>5-minute estimate</span><strong id="rawV573Estimate">0.00</strong></div>
     <div id="rawV573State" class="raw-v573-state">Choose processors to begin</div>
     <div class="raw-v573-actions">
       <button id="rawV573Fund" type="button" class="raw-v573-primary">Add 20 Demo Tokens</button>
       <button id="rawV573Reserve" type="button">Reserve Demo Slot</button>
       <button id="rawV573Start" type="button" class="raw-v573-primary">Start Session</button>
       <button id="rawV573Pause" type="button">Pause</button>
       <button id="rawV573End" type="button">End Session</button>
       <button id="rawV573Reset" type="button" class="raw-v573-quiet">Reset Demo</button>
     </div>
     <div id="rawV573Events" class="raw-v573-events" aria-label="Studio session test event history"></div>
   </aside>
 </div>
 <p class="raw-v573-footer">Demo meters are not payment or verified studio-booking records. Physical audio routing, monitoring and analog print require the studio audio interface and measured hardware verification.</p>`;
 const head=screen.querySelector(".screen-head");
 if(head)head.insertAdjacentElement("afterend",panel);else screen.prepend(panel);
 const $=id=>panel.querySelector("#"+id);
 let state=null,mode="simulation",selected=["bettermaker"],working=false,poll=null,notified="",installedMap=null;
 const fmt=n=>Number(n||0).toFixed(2);
 const duration=s=>{
   const t=Math.max(0,Math.floor(s||0));
   return String(Math.floor(t/60)).padStart(2,"0")+":"+String(t%60).padStart(2,"0");
 };
 $("rawV573Upload").addEventListener("click",()=>{
   if(typeof window.goTo==="function")window.goTo("upload");
   else document.querySelector('[data-screen="upload"]')?.click();
 });
 $("rawV573Hardware").addEventListener("click",()=>{
   const control=document.getElementById("rawV569NativePanel");
   if(control&&!control.hidden){
     control.scrollIntoView({behavior:"smooth",block:"start"});
     control.querySelector(window.rawV578LocalStudio?"[data-native-device]":"#rawV569Connect")?.focus({preventScroll:true});
   }else setNotice("Original VST3 windows require a Windows Studio host or an authenticated remote connection.");
 });
 async function scanPlugins(){
   const result=window.rawV578LocalStudio
     ?await window.RAWNative.nativeStudioV576("inventory").catch(()=>({ok:false,code:"LOCAL_INVENTORY_FAILURE"}))
     :await window.RAWNative.remoteV567({kind:"inventory"}).catch(()=>({ok:false,code:"REMOTE_IPC_FAILURE"}));
   if(!result.ok){setNotice(result.code||"Studio inventory unavailable");return;}
   installedMap=new Map(result.devices.map(d=>[d.id,d.originalVst3Installed]));
   const wes=[installedMap.get("ngBusComp"),installedMap.get("ngTubeComp")];
   $("rawV573WesStatus").textContent=wes.every(Boolean)?
     "Both original VST3s installed · physical control still unverified":
     wes.some(Boolean)?"One original VST3 detected · hardware unverified":
       "Neither WesAudio original VST3 detected at scanned location";
   render();setNotice("Original VST3 installation scan finished. Hardware connections must be tested separately.");
 }
 $("rawV573Inventory").addEventListener("click",()=>void scanPlugins());
 function setNotice(message){notified=message;$("rawV573State").textContent=message;}
 async function cmd(command,arg){
   try{return await window.RAWNative.studioV573(command,arg);}
   catch{return {ok:false,code:"STUDIO_SESSION_IPC_UNAVAILABLE"};}
 }
 function enabled(button,yes){$(button).disabled=!yes;}
 function render(){
   if(!state)return;
   const locked=["running","reserved"].includes(state.phase);
   const current=state.phase==="paused"?"running":state.phase;
   const order=["setup","reserved","running","ended"];
   const stageIndex=order.indexOf(current);
   for(const node of panel.querySelectorAll("[data-stage]")){
     const i=order.indexOf(node.dataset.stage);
     node.classList.toggle("current",i===stageIndex);
     node.classList.toggle("complete",i<stageIndex);
   }
   const finished=state.phase==="ended";
   const devices=state.catalogue;
   for(const btn of panel.querySelectorAll("[data-mode]")){
     btn.classList.toggle("selected",btn.dataset.mode===mode);
     btn.disabled=locked||finished;
   }
   $("rawV573ModeDesc").textContent=mode==="simulation"?
     "All three processors can be selected in a safe, simulated chain":
     "Original VST3 editor preview only · physical control and audio routing not verified";
   $("rawV573Catalogue").replaceChildren(...devices.map(d=>{
     const card=document.createElement("button");
     card.type="button";card.className="raw-v573-device"+(selected.includes(d.id)?" active":"");
     card.disabled=locked||finished||(mode==="hardware-pilot"&&d.id!=="bettermaker");
     const head=document.createElement("span");head.className="raw-v573-device-head";
     const tag=document.createElement("b");tag.textContent=d.deviceClass;
     const status=document.createElement("small");
     status.textContent=d.hardware==="verified-pilot"?"CONTROL VERIFIED":"INTEGRATION PENDING";
     status.className=d.hardware==="verified-pilot"?"raw-v573-verified":"raw-v573-pending";
     head.append(tag,status);
     const title=document.createElement("strong");title.textContent=d.name;
     const info=document.createElement("em");
     const installed=installedMap?.get(d.id);
     info.textContent=d.detail+(installed===undefined?"":installed?" · VST3 FOUND ON STUDIO":" · VST3 NOT FOUND ON STUDIO");
     const price=document.createElement("span");price.className="raw-v573-device-price";
     price.textContent=fmt(d.rateCentsHour/100)+" test tokens / hour";
     const choose=document.createElement("span");choose.className="raw-v573-device-select";
     choose.textContent=selected.includes(d.id)?"✓ SELECTED":"＋ ADD TO CHAIN";
     card.append(head,title,info,price,choose);
     card.addEventListener("click",()=>toggleDevice(d.id));
     return card;
   }));
   const chainHost=$("rawV573Chain");
   chainHost.replaceChildren();
   selected.forEach((id,i)=>{
     const d=devices.find(v=>v.id===id);
     const step=document.createElement("div");step.className="raw-v573-chain-node";
     const label=document.createElement("div");label.className="raw-v573-chain-identity";
     const num=document.createElement("span");num.textContent=String(i+1).padStart(2,"0");
     const name=document.createElement("strong");name.textContent=d?.name||id;
     label.append(num,name);
     const controls=document.createElement("div");controls.className="raw-v573-chain-move";
     for(const [text,delta] of [["↑",-1],["↓",1]]){
       const b=document.createElement("button");b.type="button";b.textContent=text;
       b.disabled=locked||finished||(i+delta<0)||(i+delta>=selected.length);
       b.setAttribute("aria-label",delta<0?"Move processor earlier":"Move processor later");
       b.addEventListener("click",()=>reorder(i,i+delta));
       controls.append(b);
     }
     const open=document.createElement("button");
     open.type="button";open.textContent="OPEN VST3 WINDOW";
     open.className="raw-v578-open-original";
     open.title="Open the installed original vendor VST3 in its own floating Windows window";
     open.addEventListener("click",()=>{
       const control=document.getElementById("rawV569NativePanel");
       if(!control||control.hidden){
         setNotice("Original Studio Console requires Windows native RAW pilot or authenticated remote studio.");
         return;
       }
       if(window.rawV578LocalStudio){
         window.dispatchEvent(new CustomEvent("raw-studio-select-native-device",{detail:{deviceId:id}}));
       }else{
         control.scrollIntoView({behavior:"smooth",block:"start"});
         control.querySelector("#rawV569Connect")?.focus({preventScroll:true});
       }
     });
     controls.append(open);
     step.append(label,controls);chainHost.append(step);
     if(i!==selected.length-1){
       const link=document.createElement("span");link.className="raw-v573-chain-link";
       link.textContent="↓ ANALOG SIGNAL PATH (PLANNED) ↓";chainHost.append(link);
     }
   });
   $("rawV573Balance").textContent=Number(state.remainingTokens).toFixed(4);
   $("rawV573Rate").textContent=fmt(state.rateTokensHour)+" / h";
   $("rawV573Elapsed").textContent=duration(state.elapsedSeconds);
   $("rawV573Spent").textContent=Number(state.spentTokens).toFixed(4);
   $("rawV573Estimate").textContent=fmt(state.rateTokensHour*5/60)+" tokens";
   $("rawV573Warning").textContent=state.warning;
   if(!notified)$("rawV573State").textContent={
     setup:"Build a chain · add demo credit · reserve",
     reserved:"Studio slot reserved (local simulation)",
     running:"SESSION RUNNING · demo credit is decreasing",
     paused:"PAUSED · restart or finish",
     ended:"SESSION FINISHED · review credits and reset"
   }[state.phase]||state.phase;
   enabled("rawV573Fund",!state.funded&&!finished);
   enabled("rawV573Reserve",state.funded&&!finished&&(state.phase==="setup"||state.phase==="paused")&&Number(state.remainingTokens)>0);
   enabled("rawV573Start",state.funded&&(state.phase==="reserved"||state.phase==="paused")&&state.reservation&&Number(state.remainingTokens)>0);
   enabled("rawV573Pause",state.phase==="running");
   enabled("rawV573End",["running","paused","reserved"].includes(state.phase));
   enabled("rawV573Reset",state.phase!=="running");
   const eventHost=$("rawV573Events");
   eventHost.replaceChildren(...state.events.slice().reverse().slice(0,5).map(e=>{
     const line=document.createElement("div");line.textContent=e.kind+" · "+e.detail;return line;
   }));
 }
 async function refresh(){
   if(!state||document.hidden||!screen.classList.contains("active"))return;
   const r=await cmd("status");
   if(r.ok){state=r.result;notified="";render();}
 }
 async function execute(name,arg){
   if(working)return;
   working=true;
   const result=await cmd(name,arg);
   if(result.ok){state=result.result;notified="";render();}
   else{
     // Revert optimistic controls if the Electron session engine rejects the edit.
     selected=state?.chain?.slice()||selected;mode=state?.mode||mode;
     render();setNotice(result.code||"Studio unavailable");
   }
   working=false;
 }
 async function configure(){
   if(working)return;
   await execute("configure",{nextChain:selected,nextMode:mode});
 }
 function toggleDevice(id){
   if(mode==="hardware-pilot"&&id!=="bettermaker")return;
   const next=selected.includes(id)?selected.filter(v=>v!==id):[...selected,id];
   if(!next.length)return setNotice("Select at least one device");
   selected=next;void configure();
 }
 function reorder(from,to){
   const next=selected.slice();const [moved]=next.splice(from,1);next.splice(to,0,moved);
   selected=next;void configure();
 }
 for(const button of panel.querySelectorAll("[data-mode]")){
   button.addEventListener("click",()=>{
     if(working)return;
     mode=button.dataset.mode;
     if(mode==="hardware-pilot")selected=["bettermaker"];
     void configure();
   });
 }
 for(const [id,action] of [
   ["rawV573Fund","fund"],["rawV573Reserve","reserve"],["rawV573Start","start"],
   ["rawV573Pause","pause"],["rawV573End","end"],["rawV573Reset","reset"]
 ]){
   $(id).addEventListener("click",async()=>{
     await execute(action);
     if(action==="reset"&&state?.phase==="setup"){selected=["bettermaker"];mode="simulation";}
   });
 }
 (async()=>{
   try{
     const info=await window.RAWNative.getRuntimeInfo();
     if(!info?.testMode||!info?.localApp)return;
     const r=await cmd("status");
     if(!r.ok)return;
     state=r.result;selected=state.chain.slice();mode=state.mode;
     panel.hidden=false;render();
     poll=setInterval(refresh,500);
   }catch{}
 })();
 window.addEventListener("beforeunload",()=>{if(poll)clearInterval(poll);});
})();
