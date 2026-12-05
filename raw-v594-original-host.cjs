/* RAW V594 original VST3 editor host. Ships SDK EditorHost only; no vendor plug-in.
 * Local launch only; never screenshot streams, remote pointers, shell or arbitrary paths.
 */
"use strict";
const fs=require("node:fs"),path=require("node:path"),cp=require("node:child_process");
const {findOriginalVst3}=require("./raw-v573-native-inventory.cjs");
function createHost({resources=process.resourcesPath,platform=process.platform,
 exists=fs.existsSync,find=findOriginalVst3,spawn=cp.spawn}={}){
 let child=null;
 const hostPath=path.join(resources,"native","editorhost.exe");
 const allowedRoot="C:\\Program Files\\Common Files\\VST3";
 function inspect(){
  const raw=find("bettermaker");
  const plugin=typeof raw==="string"&&path.win32.isAbsolute(raw)&&
    raw.toLowerCase().startsWith(allowedRoot.toLowerCase()+"\\")&&
    raw.toLowerCase().endsWith(".vst3")&&exists(raw)?raw:null;
  return {ok:true,hostIncluded:platform==="win32"&&exists(hostPath),
   vendorPluginInstalled:!!plugin,ready:platform==="win32"&&exists(hostPath)&&!!plugin,
   originalVendorGui:true,parameterAutomationConnected:false,
   hardwareVerified:false,plugin};
 }
 function status(){
  const info=inspect();
  const {plugin,...publicInfo}=info;
  return {...publicInfo,running:!!(child&&child.exitCode===null&&!child.killed)};
 }
 function open(){
  const info=inspect();
  if(platform!=="win32")return {ok:false,code:"WINDOWS_ONLY"};
  if(!info.hostIncluded)return {ok:false,code:"EDITORHOST_NOT_BUNDLED"};
  if(!info.vendorPluginInstalled)return {ok:false,code:"INSTALL_OFFICIAL_BETTERMAKER_VST3"};
  if(child&&child.exitCode===null&&!child.killed)return {ok:true,code:"ORIGINAL_EDITOR_ALREADY_OPEN"};
  try{
   child=spawn(hostPath,[info.plugin],{shell:false,windowsHide:false,stdio:"ignore"});
   child.on("error",()=>{child=null;});
   return {ok:true,code:"ORIGINAL_EDITOR_PROCESS_STARTED_NOT_HARDWARE_VERIFIED"};
  }catch{return {ok:false,code:"EDITORHOST_START_FAILED"};}
 }
 function close(){
  if(!child)return {ok:true,code:"NOT_RUNNING"};
  try{child.kill();child=null;return {ok:true,code:"STOP_REQUESTED"};}
  catch{return {ok:false,code:"STOP_FAILED"};}
 }
 return {status,open,close};
}
module.exports={createHost};
