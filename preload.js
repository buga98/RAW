// RAW Electron preload — minimal native capability surface.
// This isolated bridge NEVER exposes Node, require, filesystem or arbitrary processes.
"use strict";
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("RAWNative", Object.freeze({
  openPluginSession: () => ipcRenderer.invoke("open-plugin-session"),
  getRuntimeInfo: () => ipcRenderer.invoke("raw-runtime-info"),
  restoreLoginFocus: () => ipcRenderer.invoke("raw-restore-login-focus"),
  runAudioV5Diagnostic: (scenario) => ipcRenderer.invoke("raw-v5-diagnostics",scenario),
  runAudioV5Worker: (action) => ipcRenderer.invoke("raw-v5-worker-command",action),
  // V567 command is validated in main and only accepted from the dedicated viewer window.
  remoteV567: (payload) => ipcRenderer.invoke("raw-v567-remote-command",payload),
  parameterV592: (payload) => ipcRenderer.invoke("raw-v592-parameter-command",payload),
  parameterV597: (payload) => ipcRenderer.invoke("raw-v597-original-parameter",payload),
  originalVst3: (action) => ipcRenderer.invoke("raw-v594-original-vst3",action),
  onOriginalVst3Parameter: (callback) => {
    if(typeof callback!=="function")return;
    ipcRenderer.on("raw-v596-original-param-info",(_event,data)=>{
      if(data&&Number.isSafeInteger(data.id)&&Number.isSafeInteger(data.stepCount)&&
        typeof data.title==="string"&&Number.isFinite(data.defaultNormalized))
        callback({id:data.id,stepCount:data.stepCount,flags:data.flags,
          defaultNormalized:data.defaultNormalized,title:data.title.slice(0,128)});
    });
  },
  onOriginalVst3Edit: (callback) => {
    if(typeof callback!=="function")return;
    ipcRenderer.on("raw-v595-original-param-edit",(_event,data)=>{
      if(data&&Number.isSafeInteger(data.id)&&Number.isFinite(data.normalized)&&Number.isFinite(data.plain))
        callback({id:data.id,normalized:data.normalized,plain:data.plain});
    });
  },
  studioV573: (command,options) => ipcRenderer.invoke("raw-v573-studio-session",command,options),
  uploadOriginalV590: (idToken,sessionId) => ipcRenderer.invoke("raw-v590-pick-and-upload",{idToken,sessionId}),
  privateAudioUploadV606: () => ipcRenderer.invoke("raw-v606-private-audio-upload"),
  liveV610: (offer) => ipcRenderer.invoke("raw-v610-live-offer",offer),
  nativeStudioV576: (command,deviceId) => ipcRenderer.invoke("raw-v576-studio-device",command,deviceId)
}));
