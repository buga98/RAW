/* RAW V5.68: persistent, private, single-process Win32 capture/pointer worker.
 * Explicit pilot only. Never accepts arbitrary executable paths from remote requests.
 */
"use strict";
const path=require("node:path");
const {spawn}=require("node:child_process");
const readline=require("node:readline");
const ACTIONS=new Set(["frame","down","move","up"]);
function createNativeWorker({root=__dirname,spawnImpl=spawn,timeoutMs=10000}={}){
 let child=null,reader=null,active=null;
 const pending=[];
 let closing=false;
 function fail(error){
   if(active){clearTimeout(active.timer);active.reject(error);active=null;}
   while(pending.length)pending.shift().reject(error);
 }
 function cleanup(){
   if(reader){reader.close();reader=null;}
   child=null;
 }
 function start(){
   if(closing)throw new Error("NATIVE_WORKER_CLOSED");
   if(child)return;
   const script=path.join(root,"scripts","raw-v568-native-worker.ps1");
   const proc=spawnImpl("powershell.exe",[
     "-NoLogo","-NoProfile","-NonInteractive","-ExecutionPolicy","Bypass","-File",script
   ],{windowsHide:true,stdio:["pipe","pipe","pipe"],shell:false,detached:false});
   child=proc;
   let stderr="";
   proc.stderr.on("data",chunk=>{stderr=(stderr+String(chunk)).slice(-300);});
   proc.on("error",error=>{
     fail(new Error("NATIVE_WORKER_START_FAILED: "+String(error.message).slice(0,160)));
     if(child===proc)cleanup();
   });
   proc.on("exit",(code)=>{
     fail(new Error("NATIVE_WORKER_EXITED "+code+(stderr?": "+stderr:"")));
     if(child===proc)cleanup();
   });
   reader=readline.createInterface({input:proc.stdout,crlfDelay:Infinity});
   reader.on("line",line=>{
     if(!active)return;
     const task=active;active=null;clearTimeout(task.timer);
     try{
       const data=JSON.parse(line);
       if(data.ok!==true)task.reject(new Error(String(data.error||"NATIVE_WORKER_ERROR").slice(0,200)));
       else task.resolve(data);
     }catch{task.reject(new Error("NATIVE_WORKER_INVALID_RESPONSE"));}
     pump();
   });
 }
 function pump(){
   if(active||!pending.length||closing)return;
   try{start();}
   catch(error){fail(error);return;}
   if(!child||!child.stdin.writable){fail(new Error("NATIVE_WORKER_NOT_READY"));return;}
   active=pending.shift();
   const task=active;
   task.timer=setTimeout(()=>{
     if(active===task){
       fail(new Error("NATIVE_WORKER_TIMEOUT"));
       child?.kill();
     }
   },timeoutMs);
   child.stdin.write(JSON.stringify(task.command)+"\n",error=>{
     if(error&&active===task){
       fail(new Error("NATIVE_WORKER_WRITE_FAILED"));
       child?.kill();
     }
   });
 }
 function invoke(script,action,x,y){
   if(!ACTIONS.has(action))return Promise.reject(new Error("INVALID_WORKER_ACTION"));
   const command={action};
   if(action!=="frame"){
     const a=Number(x),b=Number(y);
     if(!Number.isFinite(a)||!Number.isFinite(b)||a<0||a>1||b<0||b>1)
       return Promise.reject(new Error("INVALID_WORKER_COORDINATES"));
     command.x=a;command.y=b;
   }
   if(closing)return Promise.reject(new Error("NATIVE_WORKER_CLOSED"));
   if(pending.length>24)return Promise.reject(new Error("NATIVE_WORKER_QUEUE_FULL"));
   return new Promise((resolve,reject)=>{
     pending.push({command,resolve,reject,timer:null});
     pump();
   });
 }
 function close(){
   closing=true;
   fail(new Error("NATIVE_WORKER_CLOSED"));
   const proc=child;cleanup();
   if(proc){try{proc.stdin.end();proc.kill();}catch{}}
 }
 return Object.freeze({invoke,close});
}
module.exports={createNativeWorker};
