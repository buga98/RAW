// RAW Electron main process. Renderer has NO Node.js globals.
// One explicitly named, main-process-validated IPC operation is available.
"use strict";
const { app, BrowserWindow, ipcMain } = require("electron");
const { spawn } = require("node:child_process");
const { existsSync } = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const REAPER_PATH = "C:\\Program Files\\REAPER (x64)\\reaper.exe";
const PROJECT_PATH = "C:\\RAW\\hardware-test.rpp";
const INDEX_FILE = path.join(__dirname, "index.html");
const INDEX_URL = pathToFileURL(INDEX_FILE).href;
// Fail closed to LOCAL TEST even when Electron is launched directly without npm.
const TEST_MODE = process.env.RAW_TEST_MODE === "1" || process.env.RAW_TEST_MODE === undefined;
function isLocalAppUrl(candidate){
  try{
    const u = new URL(candidate);
    return u.protocol === "file:" && u.origin === "null" &&
      u.href.split(/[?#]/,1)[0] === INDEX_URL;
  }catch{return false;}
}
function createWindow(){
  const win = new BrowserWindow({
    width: 1400, height: 900,
    minWidth: 1000, minHeight: 700,
    backgroundColor: "#07111f",
    icon: path.join(__dirname, "icon.png"),
    title: "RAW Mastering · Remote Audio Workstation",
    webPreferences:{
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration:false,
      contextIsolation:true,
      sandbox:true,
      webviewTag:false
    }
  });
  win.webContents.setWindowOpenHandler(()=>({action:"deny"}));
  win.webContents.on("will-navigate",(event,url)=>{
    if(!isLocalAppUrl(url))event.preventDefault();
  });
  // V579: maximize the MAIN RAW workspace, not a kiosk/OS fullscreen.
  // Taskbar, Alt+Tab and separate native vendor plugin windows stay usable.
  // Guard flag preserves ordinary desktop beta and remote Mac behavior.
  if(process.platform==="win32" && process.env.RAW_V579_WINDOWED!=="1"){
    win.maximize();
  }
  // Absolute path works both in source checkout and when packed in desktop-beta/app.
  win.loadFile(INDEX_FILE,TEST_MODE?{query:{testMode:"1"}}:undefined);
}
ipcMain.handle("raw-runtime-info",event=>({
  testMode:TEST_MODE&&isLocalAppUrl(event.sender.getURL()),
  localApp:isLocalAppUrl(event.sender.getURL()),
  runtimePlatform:process.platform,
  localStudioNativeEnabled:process.platform==="win32" && TEST_MODE && process.env.RAW_V566_NATIVE_PILOT==="1" && process.env.RAW_DESKTOP_BETA!=="1",
  developerUiEnabled: TEST_MODE && process.env.RAW_V585_SHOW_DEVELOPER==="1",
  audioUploadV590Enabled: require("./raw-v590-electron-audio-upload.cjs").enabled(process.env),
  privateAudioUploadV606Enabled: require("./raw-v606-private-audio-upload.cjs").enabled(process.env),
  liveV610Enabled: require("./raw-v610-live-signaling.cjs").enabled(process.env),
  parameterV592Enabled: TEST_MODE && process.env.RAW_V592_PARAMETER_PILOT==="1",
  remotePilotEnabled: TEST_MODE && process.env.RAW_V567_REMOTE_PILOT==="1" &&
    process.env.RAW_DESKTOP_BETA!=="1" && /^[A-Za-z0-9_-]{32,256}$/.test(process.env.RAW_V567_TOKEN||"")
}));
// V594 local original VST3 EditorHost — bundled Steinberg host, vendor plugin external.
const rawV594Host=process.env.RAW_V594_BUNDLED_HOST==="1"
  ?require("./raw-v594-original-host.cjs").createHost({
    onParameter:process.env.RAW_V595_NATIVE_CAPTURE==="1"?(parameter)=>{
      for(const win of BrowserWindow.getAllWindows()){
        if(!win.isDestroyed()&&isLocalAppUrl(win.webContents.getURL()))
          win.webContents.send("raw-v596-original-param-info",parameter);
      }
    }:null,
    onEdit:process.env.RAW_V595_NATIVE_CAPTURE==="1"?(edit)=>{
      for(const win of BrowserWindow.getAllWindows()){
        if(!win.isDestroyed()&&isLocalAppUrl(win.webContents.getURL()))
          win.webContents.send("raw-v595-original-param-edit",edit);
      }
    }:null
  }):null;
let rawV597Sender=null;
ipcMain.handle("raw-v597-original-parameter",(event,input)=>{
 const owner=BrowserWindow.fromWebContents(event.sender);
 if(!TEST_MODE||process.env.RAW_V597_UNIVERSAL_PILOT!=="1"||
   !owner||owner.isDestroyed()||!isLocalAppUrl(event.sender.getURL()))
  return {ok:false,code:"V597_DISABLED_OR_UNTRUSTED"};
 const {validate}=require("./raw-v597-vst3-contract.cjs");
 const cmd=validate(input);
 if(!cmd)return {ok:false,code:"INVALID_VST3_PARAMETER"};
 try{
  if(!rawV597Sender)rawV597Sender=require("./raw-v597-vst3-client.cjs").createClient({
    relayUrl:process.env.RAW_V591_RELAY_URL,clientToken:process.env.RAW_V591_CLIENT_TOKEN
  });
  return rawV597Sender(cmd);
 }catch{return {ok:false,code:"V597_TRANSPORT_SETUP_FAILED"};}
});
ipcMain.handle("raw-v594-original-vst3",(event,action)=>{
 const owner=BrowserWindow.fromWebContents(event.sender);
 if(!TEST_MODE||!rawV594Host||!owner||owner.isDestroyed()||!isLocalAppUrl(event.sender.getURL()))
  return {ok:false,code:"ORIGINAL_VST3_HOST_UNAVAILABLE"};
 if(action==="status")return rawV594Host.status();
 if(action==="open")return rawV594Host.open();
 if(action==="close")return rawV594Host.close();
 return {ok:false,code:"UNSUPPORTED_ACTION"};
});
app.on("before-quit",()=>{try{rawV594Host?.close();}catch{}});
// V592 data-only remote pilot. Only the trusted RAW renderer may send allowlisted values.
let rawV592Sender=null;
ipcMain.handle("raw-v592-parameter-command",(event,input)=>{
 const owner=BrowserWindow.fromWebContents(event.sender);
 if(!TEST_MODE||process.env.RAW_V592_PARAMETER_PILOT!=="1"||
    !owner||owner.isDestroyed()||!isLocalAppUrl(event.sender.getURL()))
  return {ok:false,code:"V592_DISABLED_OR_UNTRUSTED"};
 const {validate}=require("./raw-v592-parameter-contract.cjs");
 const command=validate(input);
 if(!command)return {ok:false,code:"INVALID_PARAMETER"};
 try{
  if(!rawV592Sender)rawV592Sender=require("./raw-v592-parameter-client.cjs").createClient({
   relayUrl:process.env.RAW_V591_RELAY_URL,
   clientToken:process.env.RAW_V591_CLIENT_TOKEN
  });
  return rawV592Sender(command);
 }catch{return {ok:false,code:"V592_CLIENT_NOT_CONFIGURED"};}
});
ipcMain.handle("raw-restore-login-focus",event=>{
  const sender=event?.sender;
  const owner=sender?BrowserWindow.fromWebContents(sender):null;
  if(!owner||owner.isDestroyed()||!isLocalAppUrl(sender.getURL()))
    return {ok:false,code:"UNTRUSTED_RENDERER"};
  if(owner.isMinimized())return {ok:false,code:"WINDOW_MINIMIZED"};
  // Validated IPC can only refocus its own RAW BrowserWindow. Never launch
  // another app, run arbitrary commands or change the OS-wide focus policy.
  owner.focus();
  owner.webContents.focus();
  return {ok:true};
});
ipcMain.handle("open-plugin-session",async event=>{
  // Fixed command only. No arbitrary user-supplied binary, arguments, paths or shell.
  const owner=BrowserWindow.fromWebContents(event.sender);
  if(!owner||owner.isDestroyed()||!isLocalAppUrl(event.sender.getURL()))
    return {ok:false,code:"UNTRUSTED_RENDERER"};
  if(TEST_MODE)return {ok:false,code:"DISABLED_IN_TEST_MODE"};
  if(process.platform!=="win32")return {ok:false,code:"WINDOWS_STUDIO_ONLY"};
  if(!existsSync(REAPER_PATH)||!existsSync(PROJECT_PATH))
    return {ok:false,code:"REAPER_OR_PROJECT_NOT_FOUND"};
  return await new Promise(resolve=>{
    const child=spawn(REAPER_PATH,[PROJECT_PATH],{detached:true,stdio:"ignore",windowsHide:true,shell:false});
    child.once("error",()=>resolve({ok:false,code:"STUDIO_LAUNCH_FAILED"}));
    child.once("spawn",()=>{child.unref();resolve({ok:true,status:"process-started-not-DAW-confirmed"});});
  });
});
// V5.73 Studio Session laboratory. Isolated demo credit, reservation and rack state.
// No Firebase writes, no Stripe, no physical hardware or audio dispatch.
let rawV573Session=null;
ipcMain.handle("raw-v573-studio-session",(event,command,arg)=>{
  const sender=event?.sender;
  const owner=sender?BrowserWindow.fromWebContents(sender):null;
  if(!TEST_MODE||process.env.RAW_DESKTOP_BETA==="1"||!owner||
     owner.isDestroyed()||!isLocalAppUrl(sender.getURL()))
    return {ok:false,code:"LOCAL_TEST_ONLY"};
  if(typeof command!=="string"||!new Set([
    "status","configure","fund","reserve","start","pause","end","reset"
  ]).has(command))return {ok:false,code:"INVALID_COMMAND"};
  try{
    if(!rawV573Session){
      rawV573Session=require("./raw-v573-studio-session.cjs").createStudioSession();
    }
    const result=rawV573Session.command(command,arg);
    return {ok:true,result};
  }catch(error){
    return {ok:false,code:String(error?.message||"STUDIO_SESSION_ERROR").slice(0,100)};
  }
});
// Strictly offline, finite diagnostic menu. This never opens a studio adapter.
const RAW_V5_DIAGNOSTIC_SCENARIOS = new Set([
  "clean", "latency", "swap", "gain", "clip", "hash-mismatch", "abort", "invalid-block"
]);
ipcMain.handle("raw-v5-diagnostics",async(event,scenario)=>{
  const sender=event?.sender;
  const owner=sender?BrowserWindow.fromWebContents(sender):null;
  if(!TEST_MODE||!owner||owner.isDestroyed()||!isLocalAppUrl(sender.getURL()))
    return {ok:false,code:"LOCAL_TEST_ONLY"};
  if(typeof scenario!=="string"||!RAW_V5_DIAGNOSTIC_SCENARIOS.has(scenario))
    return {ok:false,code:"INVALID_SCENARIO"};
  try {
    // Fixed relative module and fixed scenario. No user paths, ports or commands.
    const {runVirtualAudioScenario}=await import("./raw-v5-diagnostics-runner-v5.mjs");
    return {ok:true,result:runVirtualAudioScenario(scenario)};
  }catch(error){
    console.warn("RAW V5 offline diagnostic failed",error?.message);
    return {ok:false,code:"DIAGNOSTIC_UNAVAILABLE"};
  }
});
// V5.4: virtual PCM thread manager. NO hardware control, remote network or billing.
const RAW_V5_WORKER_ACTIONS=new Set(["start","status","cancel","reset","crash","hang"]);
let rawV5WorkerManager=null;
ipcMain.handle("raw-v5-worker-command",(event,action)=>{
  const sender=event?.sender;
  const owner=sender?BrowserWindow.fromWebContents(sender):null;
  if(!TEST_MODE||!owner||owner.isDestroyed()||!isLocalAppUrl(sender.getURL()))
    return {ok:false,code:"LOCAL_TEST_ONLY"};
  if(typeof action!=="string"||!RAW_V5_WORKER_ACTIONS.has(action))
    return {ok:false,code:"INVALID_WORKER_COMMAND"};
  try{
    if(!rawV5WorkerManager){
      const {createVirtualAudioWorkerManager}=require("./raw-v5-audio-worker-manager.cjs");
      rawV5WorkerManager=createVirtualAudioWorkerManager({
        workerUrl:pathToFileURL(path.join(__dirname,"raw-v5-audio-worker-thread.mjs"))
      });
    }
    return rawV5WorkerManager.command(action);
  }catch(error){
    console.warn("RAW V5 worker IPC unavailable",error?.message);
    return {ok:false,code:"WORKER_UNAVAILABLE"};
  }
});
app.on("before-quit",()=>{rawV5WorkerManager?.close();});
app.whenReady().then(()=>{
  if(process.platform==="win32")app.setAppUserModelId(
    process.env.RAW_DESKTOP_BETA==="1"
      ? "com.raw.mastering.desktop.beta"
      : "com.raw.remote-studio"
  );
  createWindow();
  // V610: opt-in receive-only audio signaling; independent from V597 control.\n  require("./raw-v610-live-signaling.cjs").register({\n    ipcMain,BrowserWindow,appUrl:INDEX_URL,env:process.env\n  });\n  // V5.90: optional authenticated original-audio upload; native file picker,
  // fixed HTTPS endpoint; never accepts renderer-supplied filesystem path.
  require("./raw-v606-private-audio-upload.cjs").register({
    ipcMain,BrowserWindow,dialog:require("electron").dialog,
    appUrl:INDEX_URL,env:process.env
  });
  require("./raw-v590-electron-audio-upload.cjs").register({
    ipcMain,BrowserWindow,dialog:require("electron").dialog,
    appUrl:INDEX_URL,env:process.env
  });
  // V5.67: client-only remote original vendor viewer, authenticated via loopback SSH tunnel.
  if(process.env.RAW_V567_REMOTE_PILOT==="1"){
    require("./raw-v567-remote-client.cjs").install({
      electron:{BrowserWindow,ipcMain,Menu:require("electron").Menu},root:__dirname
    });
  }
  // V5.66: opt-in, local studio-only native VST3 pilot menu. No renderer IPC.
  if(process.env.RAW_V566_NATIVE_PILOT==="1"){
    require("./raw-v566-native-pilot.cjs").installElectronPilot({
      electron:{app,BrowserWindow,ipcMain,Menu:require("electron").Menu,dialog:require("electron").dialog},
      root:__dirname
    });
  }
});
app.on("window-all-closed",()=>{if(process.platform!=="darwin")app.quit();});
 // macOS keeps the app in Dock after all windows close. Reopening from Dock
 // must restore the LOCAL TEST interface without changing IPC trust boundaries.
 app.on("activate",()=>{
   if(process.platform==="darwin"&&BrowserWindow.getAllWindows().length===0)
     createWindow();
 });
