"use strict";
const {contextBridge,ipcRenderer}=require("electron");
contextBridge.exposeInMainWorld("RAWV592Setup",Object.freeze({
 start:(clientToken)=>ipcRenderer.invoke("raw-v592-start",{clientToken})
}));
