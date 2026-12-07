/* RAW V597 Windows Studio original VST3 controller host.
 * Invokes official compiled SDK EditorHost via stdin on a UI-thread queue;
 * reads native getParamNormalized readback. NEVER asserts physical USB state.
 */
"use strict";
const fs=require("node:fs"),path=require("node:path"),cp=require("node:child_process");
const {findOriginalVst3}=require("./raw-v573-native-inventory.cjs");
const {validate}=require("./raw-v597-vst3-contract.cjs");
function createStudioHost({exe=path.join(__dirname,"native","editorhost.exe"),
 plugin=findOriginalVst3("bettermaker"),spawn=cp.spawn}={}){
 let child=null,buffer="",ready=false,readyPromise=null,readyResolve=null;
 const awaiting=new Map(),nativeDisplay=new Map();
 function stop(){
  nativeDisplay.clear();
  for(const p of awaiting.values()){clearTimeout(p.timer);p.resolve({ok:false,code:"HOST_STOPPED"});}
  awaiting.clear();
  if(child){try{child.kill();}catch{}child=null;}
  ready=false;
 }
 function onLine(line){
  const display=/^RAW_V598_DISPLAY (\d{1,16}) (\d{1,10}) ([A-Za-z0-9._+\-]{1,128})$/.exec(line);
  if(display)nativeDisplay.set(Number(display[1]),{id:Number(display[2]),text:display[3]});
  if(line==="RAW_V597_STUDIO_READY"){ready=true;readyResolve?.({ok:true});readyResolve=null;return;}
  const a=/^RAW_V597_APPLIED (\d{1,16}) (\d{1,10}) (\d+(?:\.\d+)?) ([01])$/.exec(line);
  if(a){
   const seq=Number(a[1]),p=awaiting.get(seq);
   if(p&&Number(a[2])===p.cmd.id){
    awaiting.delete(seq);clearTimeout(p.timer);
    const got=Number(a[3]),accepted=a[4]==="1";
    const matches=Number.isFinite(got)&&got>=0&&got<=1&&Math.abs(got-p.cmd.normalized)<0.0001;
    const vendorDisplay=nativeDisplay.get(seq);
    nativeDisplay.delete(seq);
    p.resolve({ok:accepted&&matches,
      code:!accepted?"VST3_SET_REJECTED":!matches?"VST3_CONTROLLER_READBACK_MISMATCH":"VST3_CONTROLLER_APPLIED",
      id:p.cmd.id,requestedNormalized:p.cmd.normalized,readbackNormalized:got,
      vendorDisplay:vendorDisplay?.id===p.cmd.id?vendorDisplay.text:null,
      matchesRequested:matches,verifiedHardware:false});
   }
   return;
  }
  const b=/^RAW_V597_REJECT (\d{1,16}) (\d{1,10}) ([A-Z_]{1,64})$/.exec(line);
  if(b){const seq=Number(b[1]),p=awaiting.get(seq);if(p){
   awaiting.delete(seq);clearTimeout(p.timer);p.resolve({ok:false,code:b[3]});}}
 }
 async function start(){
  if(ready&&child)return {ok:true};
  if(readyPromise)return readyPromise;
  if(process.platform!=="win32")return {ok:false,code:"WINDOWS_ONLY"};
  if(!fs.existsSync(exe)||!plugin||!fs.existsSync(plugin))
   return {ok:false,code:"ORIGINAL_BETTERMAKER_OR_EDITORHOST_MISSING"};
  readyPromise=new Promise(resolve=>{
   readyResolve=resolve;
   try{
    child=spawn(exe,["--componentHandler",plugin],{
     stdio:["pipe","pipe","pipe"],windowsHide:false,
     shell:false,env:{...process.env,RAW_V597_STUDIO_PIPE:"1"}});
    child.stdout.on("data",chunk=>{
     buffer+=String(chunk);
     if(buffer.length>65536)buffer=buffer.slice(-4096);
     for(let i;(i=buffer.indexOf("\n"))>=0;){
      const line=buffer.slice(0,i).trim();buffer=buffer.slice(i+1);onLine(line);
     }
    });
    const onFail=()=>{
     if(readyResolve){readyResolve({ok:false,code:"STUDIO_HOST_EXITED"});readyResolve=null;}
     stop();
    };
    child.on("error",onFail);child.on("exit",onFail);
    setTimeout(()=>{
     if(!ready&&readyResolve){readyResolve({ok:false,code:"STUDIO_HOST_READY_TIMEOUT"});readyResolve=null;stop();}
    },12000).unref();
   }catch{readyResolve?.({ok:false,code:"STUDIO_HOST_SPAWN_FAILED"});readyResolve=null;stop();}
  }).finally(()=>{readyPromise=null;});
  return readyPromise;
 }
 async function apply(input){
  const cmd=validate(input);
  if(!cmd)return {ok:false,code:"INVALID_VST3_PARAMETER"};
  const started=await start();
  if(!started.ok)return started;
  if(awaiting.size>=128)return {ok:false,code:"STUDIO_QUEUE_FULL"};
  return new Promise(resolve=>{
   const timer=setTimeout(()=>{awaiting.delete(cmd.seq);resolve({ok:false,code:"VST3_READBACK_TIMEOUT"});},5000);
   awaiting.set(cmd.seq,{cmd,timer,resolve});
   child.stdin.write("RAW_V597_SET "+cmd.seq+" "+cmd.id+" "+cmd.normalized+"\n",err=>{
    if(err&&awaiting.has(cmd.seq)){
     clearTimeout(timer);awaiting.delete(cmd.seq);
     resolve({ok:false,code:"VST3_INPUT_PIPE_FAILED"});
    }
   });
  });
 }
 return {start,apply,stop};
}
module.exports={createStudioHost};
