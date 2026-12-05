"use strict";
const {contextBridge,ipcRenderer}=require("electron");
contextBridge.exposeInMainWorld("RAWV594Setup",Object.freeze({
 start:(clientToken)=>ipcRenderer.invoke("raw-v594-start",{clientToken})
}));
