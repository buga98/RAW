/* RAW V5.66: EXPLICIT Windows studio-only launch pilot for the vendor VST3 GUI.
 * No renderer IPC, network endpoints, shell commands, hardware parameters or billing.
 * Only enabled by the local studio operator with RAW_V566_NATIVE_PILOT=1.
 * Vendor VST3 stays installed in its original path; it is never bundled.
 */
"use strict";
const path = require("node:path");
const fs = require("node:fs");
const childProcess = require("node:child_process");
const {pathToFileURL}=require("node:url");
function pathToLocalRawIndex(root){return pathToFileURL(path.join(root,"index.html")).href;}
const HOST_RELATIVE = Object.freeze([".raw-tools","vst3sdk-build","bin","Release","editorhost.exe"]);
const PLUGIN = "C:\\Program Files\\Common Files\\VST3\\Bettermaker\\MasteringEqualizer.vst3";
function pilotPaths(root) {
  return Object.freeze({host:path.join(root,...HOST_RELATIVE),plugin:PLUGIN});
}
function isEnabled(env=process.env,platform=process.platform) {
  return platform==="win32" && env.RAW_TEST_MODE==="1" &&
    env.RAW_V566_NATIVE_PILOT==="1" && env.RAW_DESKTOP_BETA!=="1";
}
function createPilot({root,env=process.env,platform=process.platform,exists=fs.existsSync,spawn=childProcess.spawn,
  findVendor=require("./raw-v573-native-inventory.cjs").findOriginalVst3}){
  let active=null,selectedDevice=null,editorReady=false,editorError=null;
  function launchDevice(deviceId="bettermaker"){
    if(!["bettermaker","ngBusComp","ngTubeComp"].includes(deviceId))
      return {ok:false,code:"DEVICE_NOT_ALLOWED"};
    if(!isEnabled(env,platform))return {ok:false,code:"LOCAL_WINDOWS_PILOT_DISABLED"};
    if(active && active.exitCode===null && !active.killed)return {ok:false,code:"HOST_ALREADY_RUNNING"};
    const {host,plugin:bettermaker}=pilotPaths(root);
    if(!exists(host))return {ok:false,code:"EDITORHOST_NOT_BUILT",path:host};
    const plugin=deviceId==="bettermaker"?bettermaker:findVendor(deviceId);
    if(!plugin||!exists(plugin))
      return {ok:false,code:"ORIGINAL_VST3_NOT_INSTALLED",deviceId};
    try{
      const child=spawn(host,[plugin],{shell:false,windowsHide:false,stdio:"ignore",detached:false});
      active=child;selectedDevice=deviceId;editorReady=env.RAW_V569_BRANDED_HOST!=="1";editorError=null;
      // V569 opt-in: brand/size the native HWND AFTER the vendor editor opens.
      // Keep vendor plugin and original V566 standalone launch unchanged.
      if(env.RAW_V569_BRANDED_HOST==="1" && child.pid){
        const brandingScript=path.join(root,"scripts","raw-v569-brand-editorhost.ps1");
        if(exists(brandingScript)){
          const branding=spawn("powershell.exe",[
            "-NoProfile","-NonInteractive","-ExecutionPolicy","Bypass",
            "-File",brandingScript,"-TargetProcessId",String(child.pid),"-DeviceId",deviceId
          ],{shell:false,windowsHide:true,stdio:["ignore","pipe","pipe"],detached:false});
          // PowerShell stdout may split the readiness marker across chunks.
          let readinessBuffer="";
          branding.stdout?.on("data",chunk=>{
            readinessBuffer=(readinessBuffer+String(chunk)).slice(-128);
            if(active===child&&readinessBuffer.includes("RAW_EDITOR_READY"))editorReady=true;
          });
          let stderr="";
          branding.stderr?.on("data",chunk=>{stderr=(stderr+String(chunk)).slice(-1600);});
          branding.on("error",()=>{if(active===child)editorError="WINDOW_HELPER_SPAWN_FAILED";});
          branding.on("exit",code=>{
            if(active===child&&!editorReady)
              editorError="WINDOW_HELPER_EXIT_"+String(code)+(stderr?": "+stderr.trim().slice(-180):"");
          });

        }else editorError="WINDOW_HELPER_NOT_FOUND";
      }
      child.once("error",()=>{if(active===child){active=null;selectedDevice=null;editorReady=false;editorError=null;}});
      child.once("exit",()=>{if(active===child){active=null;selectedDevice=null;editorReady=false;editorError=null;}});
      return {ok:true,code:"HOST_PROCESS_STARTED_NOT_HARDWARE_VERIFIED",pid:child.pid??null};
    }catch{
      active=null;selectedDevice=null;editorReady=false;
      return {ok:false,code:"HOST_SPAWN_FAILED"};
    }
  }
  function stop(){
    if(!active)return {ok:true,code:"NOT_RUNNING"};
    try{active.kill();active=null;selectedDevice=null;editorReady=false;editorError=null;return {ok:true,code:"STOP_REQUESTED"};}
    catch{return {ok:false,code:"STOP_FAILED"};}
  }
  function focusActive(){
    if(!active||active.exitCode!==null||active.killed||!active.pid)
      return {ok:false,code:"NO_ACTIVE_NATIVE_EDITOR"};
    const script=path.join(root,"scripts","raw-v579-focus-editorhost.ps1");
    if(!exists(script))return {ok:false,code:"FOCUS_SCRIPT_UNAVAILABLE"};
    try{
      const helper=spawn("powershell.exe",[
        "-NoProfile","-NonInteractive","-ExecutionPolicy","Bypass",
        "-File",script,"-TargetProcessId",String(active.pid)
      ],{shell:false,windowsHide:true,stdio:"ignore",detached:false});
      helper.on("error",()=>{});
      return {ok:true,code:"FOCUS_REQUESTED_NOT_GUARANTEED",deviceId:selectedDevice};
    }catch{return {ok:false,code:"FOCUS_UNAVAILABLE"};}
  }
  // Atomic local switch: do not confuse old and new EditorHost capture windows.
  // Never starts a second native editor before the previous process has exited.
  let switching=null;
  async function switchDevice(id){
    if(!["bettermaker","ngBusComp","ngTubeComp"].includes(id))
      return {ok:false,code:"DEVICE_NOT_ALLOWED"};
    if(switching)return {ok:false,code:"PLUGIN_SWITCH_IN_PROGRESS"};
    const run=async()=>{
      if(active&&active.exitCode===null&&!active.killed&&selectedDevice===id){
        focusActive();
        return {ok:true,code:"HOST_ALREADY_SELECTED",deviceId:id};
      }
      const previous=active;
      if(previous&&previous.exitCode===null&&!previous.killed){
        const exited=new Promise(resolve=>{
          let finished=false;
          const complete=()=>{if(!finished){finished=true;resolve(true);}};
          previous.once("exit",complete);
          previous.once("error",complete);
        });
        try{previous.kill();}catch{return {ok:false,code:"HOST_STOP_FAILED"};}
        const completed=await Promise.race([
          exited,
          new Promise(resolve=>setTimeout(()=>resolve(false),1800))
        ]);
        if(!completed)return {ok:false,code:"HOST_EXIT_TIMEOUT"};
        if(active===previous){active=null;selectedDevice=null;editorReady=false;}
      }
      const launched=launchDevice(id);
      return launched.ok?{...launched,deviceId:id}:launched;
    };
    switching=run();
    try{return await switching;}finally{switching=null;}
  }
  const launch=()=>launchDevice("bettermaker");
  function status(){const running=!!(active&&active.exitCode===null&&!active.killed);return {ok:true,deviceId:running?selectedDevice:null,editorReady:running&&editorReady,editorError:running?editorError:null};}
  return Object.freeze({launch,launchDevice,switchDevice,focusActive,stop,status,paths:pilotPaths(root)});
}
function installElectronPilot({electron,root,env=process.env,platform=process.platform}){
  if(!isEnabled(env,platform))return false;
  const {Menu,dialog,BrowserWindow,ipcMain}=electron;
  const pilot=createPilot({root,env,platform});
  // V576: local Windows RAW-only selection. Neither arbitrary plugin paths nor
  // operating-system processes can be supplied from a renderer.
  if(ipcMain){
    const rawIndex=pathToLocalRawIndex(root);
    const {withNativeOpeningCover}=require("./raw-v584-opening-cover.cjs");
    const overlayElectron={BrowserWindow,screen:require("electron").screen};
    ipcMain.handle("raw-v576-studio-device",async(event,command,deviceId)=>{
      const owner=BrowserWindow.fromWebContents(event.sender);
      const source=event.sender.getURL().split(/[?#]/)[0];
      if(!owner||owner.isDestroyed()||owner.webContents!==event.sender||source!==rawIndex)
        return {ok:false,code:"UNTRUSTED_RENDERER"};
      if(command==="inventory"){
        const {scan}=require("./raw-v573-native-inventory.cjs");
        return {ok:true,devices:scan().devices.map(d=>({
          id:d.id,originalVst3Installed:d.originalVst3Installed===true
        }))};
      }
      if(command==="status")return pilot.status();
      if(command==="focus")return pilot.focusActive();
      if(command==="switch"){
        if(!["bettermaker","ngBusComp","ngTubeComp"].includes(deviceId))
          return {ok:false,code:"DEVICE_NOT_ALLOWED"};
        return withNativeOpeningCover({
          electron:overlayElectron,root,owner,pilot,deviceId,
          run:()=>pilot.switchDevice(deviceId)
        });
      }
      if(command==="stop")return pilot.stop();
      if(command==="launch"){
        if(!["bettermaker","ngBusComp","ngTubeComp"].includes(deviceId))
          return {ok:false,code:"DEVICE_NOT_ALLOWED"};
        return withNativeOpeningCover({
          electron:overlayElectron,root,owner,pilot,deviceId,
          run:()=>pilot.launchDevice(deviceId)
        });
      }
      return {ok:false,code:"INVALID_COMMAND"};
    });
  }
  const template=[
    {label:"RAW Native VST3 Pilot",submenu:[
      {label:"Open Original Bettermaker (LOCAL TEST)",click:()=>{
        const result=pilot.launch();
        if(!result.ok)dialog.showMessageBoxSync(BrowserWindow.getFocusedWindow()||undefined,{
          type:"warning",title:"RAW Native Pilot",message:"Cannot start native VST3 host: "+result.code,
          detail:result.path||"Close Cubase/Cantabile and verify the host and original plugin."
        });
      }},
      {type:"separator"},
      {label:"Preview original WesAudio ngBusComp VST3 (IF INSTALLED)",click:()=>{
        const result=pilot.launchDevice("ngBusComp");
        if(!result.ok)dialog.showMessageBoxSync({
          type:"warning",title:"RAW Native Plugin",message:result.code,
          detail:"Install licensed WesAudio original VST3 first. Only one EditorHost pilot at a time; stop the previous host."
        });
      }},
      {label:"Preview original WesAudio ngTubeComp VST3 (IF INSTALLED)",click:()=>{
        const result=pilot.launchDevice("ngTubeComp");
        if(!result.ok)dialog.showMessageBoxSync({
          type:"warning",title:"RAW Native Plugin",message:result.code,
          detail:"Install licensed WesAudio original VST3 first. Only one EditorHost pilot at a time; stop the previous host."
        });
      }},
      {label:"Stop RAW Pilot Host",click:()=>{pilot.stop();}},
      {type:"separator"},
      {label:"Quit RAW",role:"quit"}
    ]},
    {label:"Edit",submenu:[{role:"undo"},{role:"redo"},{type:"separator"},{role:"cut"},{role:"copy"},{role:"paste"},{role:"selectAll"}]},
    {label:"View",submenu:[{role:"reload"},{role:"toggleDevTools"},{role:"resetZoom"},{role:"zoomIn"},{role:"zoomOut"}]}
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
  electron.app.on("before-quit",()=>pilot.stop());
  return true;
}
module.exports={pilotPaths,isEnabled,createPilot,installElectronPilot};
