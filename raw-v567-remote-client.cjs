/* RAW V5.67 — Mac/Windows Electron outbound pilot; loopback SSH tunnel ONLY.
 * No renderer-provided URL, token, process path or arbitrary request method.
 */
"use strict";
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const ENDPOINT="http://127.0.0.1:7099";
function allowed(env=process.env){
  return env.RAW_TEST_MODE==="1" && env.RAW_V567_REMOTE_PILOT==="1" &&
    env.RAW_DESKTOP_BETA!=="1" && typeof env.RAW_V567_TOKEN==="string" &&
    /^[A-Za-z0-9_-]{32,256}$/.test(env.RAW_V567_TOKEN);
}
function commandPayload(input){
  if(!input||typeof input!=="object")return null;
  if(input.kind==="status"||input.kind==="frame"||input.kind==="inventory")
    return {method:"GET",path:"/"+input.kind};
  if(input.kind==="pointer"){
    if(!["down","move","up"].includes(input.action)||
      typeof input.x!=="number"||typeof input.y!=="number"||
      !Number.isFinite(input.x)||!Number.isFinite(input.y)||
      input.x<0||input.x>1||input.y<0||input.y>1)return null;
    return {method:"POST",path:"/pointer",body:JSON.stringify({action:input.action,x:input.x,y:input.y})};
  }
  return null;
}
async function request(input,{env=process.env,fetchImpl=fetch}={}){
  if(!allowed(env))return {ok:false,code:"REMOTE_PILOT_DISABLED"};
  const command=commandPayload(input);
  if(!command)return {ok:false,code:"INVALID_COMMAND"};
  try{
    const response=await fetchImpl(ENDPOINT+command.path,{
      method:command.method,
      headers:{"Authorization":"Bearer "+env.RAW_V567_TOKEN,...(command.body?{"Content-Type":"application/json"}:{})},
      body:command.body,
      signal:AbortSignal.timeout(16000)
    });
    const data=await response.json();
    if(!response.ok||data.ok!==true)return {ok:false,code:data.code||"STUDIO_REQUEST_FAILED"};
    if(input.kind==="inventory"){
      const known=new Set(["bettermaker","ngBusComp","ngTubeComp"]);
      if(!Array.isArray(data.devices)||data.devices.length>3)return {ok:false,code:"INVALID_INVENTORY"};
      return {ok:true,devices:data.devices
        .filter(d=>d&&known.has(d.id))
        .map(d=>({id:d.id,originalVst3Installed:d.originalVst3Installed===true}))};
    }
    if(input.kind==="frame"){
      if(typeof data.image!=="string"||data.image.length>12*1024*1024||
        !Number.isInteger(data.width)||data.width<200||data.width>3000||
        !Number.isInteger(data.height)||data.height<150||data.height>2200)
        return {ok:false,code:"INVALID_FRAME"};
      return {ok:true,image:data.image,width:data.width,height:data.height,
        captureScope:typeof data.captureScope==="string"?data.captureScope:"legacy-window",
        captureMode:typeof data.captureMode==="string"?data.captureMode:"legacy-screen"};
    }
    return {ok:true,...(input.kind==="status"?{service:data.service,mode:data.mode}: {})};
  }catch(e){return {ok:false,code:"SSH_TUNNEL_OR_STUDIO_UNAVAILABLE"};}
}
function install({electron,root,env=process.env}){
  if(!allowed(env))return false;
  const {BrowserWindow,ipcMain,Menu}=electron;
  const file=path.join(root,"raw-v567-remote-viewer.html");
  const url=pathToFileURL(file).href;
  const rawIndexUrl=pathToFileURL(path.join(root,"index.html")).href;
  let viewer=null;
  function show(){
    if(viewer&&!viewer.isDestroyed()){viewer.show();viewer.focus();return;}
    viewer=new BrowserWindow({
      width:1220,height:940,minWidth:650,minHeight:500,
      title:"RAW - Remote Audio Workstation",
      backgroundColor:"#07111f",
      webPreferences:{
        preload:path.join(root,"preload.js"),nodeIntegration:false,
        contextIsolation:true,sandbox:true,webviewTag:false
      }
    });
    viewer.webContents.setWindowOpenHandler(()=>({action:"deny"}));
    viewer.webContents.on("will-navigate",(event,candidate)=>{if(candidate!==url)event.preventDefault();});
    viewer.loadFile(file);
    viewer.on("closed",()=>{viewer=null;});
  }
  ipcMain.handle("raw-v567-remote-command",(event,input)=>{
    const source=event.sender.getURL().split(/[?#]/)[0];
    const isViewer=viewer&&!viewer.isDestroyed()&&event.sender===viewer.webContents&&source===url;
    const owner=BrowserWindow.fromWebContents(event.sender);
    const isRawControlRoom=owner&&!owner.isDestroyed()&&source===rawIndexUrl&&
      owner.webContents===event.sender;
    if(!isViewer&&!isRawControlRoom)
      return {ok:false,code:"UNTRUSTED_VIEWER"};
    return request(input,{env});
  });
  // Keep platform-standard menu roles; do not copy Electron internal menu items.
  const template=[
    ...(process.platform==="darwin"?[{role:"appMenu"}]:[]),
    {label:"RAW Remote Studio",submenu:[
      {label:"Open Original Bettermaker Remote Viewer (LOCAL TEST)",click:show},
      {type:"separator"},{label:"Close Remote Viewer",click:()=>viewer?.close()}
    ]},
    {role:"editMenu"},{role:"viewMenu"},{role:"windowMenu"}
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
  return true;
}
module.exports={ENDPOINT,allowed,commandPayload,request,install};
