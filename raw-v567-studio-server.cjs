/* RAW V5.67 — explicitly opt-in loopback ONLY screenshot/pointer pilot.
 * Requires SSH forwarding for Mac. No local LAN/WAN listening, no shell,
 * no arbitrary file/window selection, no keyboard input and no production leases.
 */
"use strict";
const http=require("node:http");
const crypto=require("node:crypto");
const path=require("node:path");
const {execFile}=require("node:child_process");
const PORT=7099;
const MAX_BODY=1024;
const ACTIONS=new Set(["down","move","up"]);
function validToken(token){return typeof token==="string"&&token.length>=32&&token.length<=256&&/^[a-zA-Z0-9_-]+$/.test(token);}
function authorized(auth,token){
  if(typeof auth!=="string"||!auth.startsWith("Bearer ")||!validToken(token))return false;
  const got=Buffer.from(auth.slice(7)),want=Buffer.from(token);
  return got.length===want.length&&crypto.timingSafeEqual(got,want);
}
function pointerPayload(value){
  if(!value||typeof value!=="object"||Array.isArray(value)||!ACTIONS.has(value.action))return null;
  if(typeof value.x!=="number"||typeof value.y!=="number"||
    !Number.isFinite(value.x)||!Number.isFinite(value.y)||
    value.x<0||value.x>1||value.y<0||value.y>1)return null;
  return {action:value.action,x:value.x.toFixed(5),y:value.y.toFixed(5)};
}
function invokePowerShell(script,action,x,y,exec=execFile){
  return new Promise((resolve,reject)=>{
    const args=["-NoProfile","-NonInteractive","-ExecutionPolicy","Bypass","-File",script,"-Action",action];
    if(x!==undefined)args.push("-X",x,"-Y",y);
    exec("powershell.exe",args,{windowsHide:true,timeout:12000,maxBuffer:12*1024*1024},(error,stdout,stderr)=>{
      if(error)return reject(new Error(String(stderr||error.message).slice(0,600)));
      try{resolve(JSON.parse(stdout.trim()));}
      catch{return reject(new Error("INVALID_WINDOWS_CAPTURE_RESPONSE"));}
    });
  });
}
function makeServer({token,script=path.join(__dirname,"scripts","raw-v567-windows-window.ps1"),invoke=invokePowerShell}){
  if(!validToken(token))throw new Error("RAW_V567_TOKEN must be 32-256 characters of A-Z a-z 0-9 _ -");
  let frameBusy=false;
  let pointerChain=Promise.resolve();
  const send=(res,status,data)=>{
    res.writeHead(status,{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});
    res.end(JSON.stringify(data));
  };
  return http.createServer(async(req,res)=>{
    if(req.socket.remoteAddress!=="127.0.0.1"&&req.socket.remoteAddress!=="::1")
      return send(res,403,{ok:false,code:"LOCALHOST_ONLY"});
    if(!authorized(req.headers.authorization,token))return send(res,401,{ok:false,code:"UNAUTHORIZED"});
    if(req.method==="GET"&&req.url==="/status")
      return send(res,200,{ok:true,service:"RAW_V567_NATIVE_EDITOR_PILOT",mode:"LOCAL_TEST_NOT_PRODUCTION"});
    if(req.method==="GET"&&req.url==="/inventory"){
      try{
        const data=require("./raw-v573-native-inventory.cjs").scan();
        return send(res,200,{ok:true,...data});
      }catch{return send(res,503,{ok:false,code:"PLUGIN_INVENTORY_UNAVAILABLE"});}
    }
    const frame=req.method==="GET"&&req.url==="/frame";
    const pointer=req.method==="POST"&&req.url==="/pointer";
    if(!frame&&!pointer)return send(res,404,{ok:false,code:"NOT_FOUND"});
    if(frame&&frameBusy)return send(res,429,{ok:false,code:"BUSY"});
    let input=null;
    if(pointer){
      const chunks=[];let size=0;
      try{
        for await(const chunk of req){
          size+=chunk.length;
          if(size>MAX_BODY)return send(res,413,{ok:false,code:"PAYLOAD_TOO_LARGE"});
          chunks.push(chunk);
        }
        input=pointerPayload(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      }catch{return send(res,400,{ok:false,code:"INVALID_JSON"});}
      if(!input)return send(res,400,{ok:false,code:"INVALID_POINTER"});
    }
    if(frame)frameBusy=true;
    try{
      let data;
      if(frame){
        data=await invoke(script,"frame");
      }else{
        // Order down/move/up even while frame captures are in progress.
        const operation=pointerChain.then(()=>invoke(script,input.action,input.x,input.y));
        pointerChain=operation.catch(()=>{});
        data=await operation;
      }
      send(res,200,{ok:true,...data});
    }catch(error){
      send(res,503,{ok:false,code:"WINDOW_UNAVAILABLE",detail:String(error.message||error).slice(0,240)});
    }finally{if(frame)frameBusy=false;}
  });
}
if(require.main===module){
  if(process.platform!=="win32"||process.env.RAW_V567_REMOTE_PILOT!=="1"||
    process.env.RAW_DESKTOP_BETA==="1"){
    console.error("RAW_V567: WINDOWS_LOCAL_TEST_ONLY (set RAW_V567_REMOTE_PILOT=1)");
    process.exitCode=1;
  }else{
    try{
      // V568: one persistent PowerShell process for both original GUI frames and pointer events.
      // Set RAW_V568_PERSISTENT_WORKER=1 to opt in; V567 remains available as fallback.
      const native=process.env.RAW_V568_PERSISTENT_WORKER==="1"
        ?require("./raw-v568-native-worker.cjs").createNativeWorker({root:__dirname})
        :null;
      const server=makeServer({token:process.env.RAW_V567_TOKEN,
        ...(native?{invoke:native.invoke}:{})});
      if(native){
        console.log("RAW V568 persistent native window worker enabled");
        server.on("close",()=>native.close());
      }
      server.listen(PORT,"127.0.0.1",()=>{
        console.log("RAW V567/V568 private studio pilot at 127.0.0.1:"+PORT);
        console.log("Mac needs SSH -L 7099:127.0.0.1:7099; never port-forward this publicly.");
      });
      const stop=()=>server.close();
      process.once("SIGINT",stop);process.once("SIGTERM",stop);
    }catch(error){console.error(error.message);process.exitCode=1;}
  }
}
module.exports={PORT,validToken,authorized,pointerPayload,makeServer,invokePowerShell};
