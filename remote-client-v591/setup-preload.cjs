"use strict";
const {contextBridge,ipcRenderer}=require("electron");
contextBridge.exposeInMainWorld("RAWV591Setup",Object.freeze({
 start:(clientToken,localToken)=>ipcRenderer.invoke("raw-v591-start",{clientToken,localToken})
}));