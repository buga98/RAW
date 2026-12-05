"use strict";
const {contextBridge,ipcRenderer}=require("electron");
contextBridge.exposeInMainWorld("RAWV595Setup",Object.freeze({
 start:(clientToken)=>ipcRenderer.invoke("raw-v595-start",{clientToken})
}));
