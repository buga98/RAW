/* RAW V5.93 — ORIGINAL vendor VST3 readiness inventory, Windows only.
 * Read-only; no installation, hardware commands, window capture, plugin distribution.
 * This intentionally does NOT infer actual VST3 parameter IDs or USB readback.
 */
"use strict";
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const {findOriginalVst3}=require("./raw-v573-native-inventory.cjs");
const DEFAULT_HOST=[".raw-tools","vst3sdk-build","bin","Release","editorhost.exe"];
function inspect({root=__dirname,platform=process.platform,exists=fs.existsSync,
 find=findOriginalVst3,stat=fs.statSync}={}){
 if(platform!=="win32")return {ok:false,code:"WINDOWS_ONLY"};
 const vendor=find("bettermaker");
 const host=path.join(root,...DEFAULT_HOST);
 const vendorPresent=typeof vendor==="string"&&!!vendor&&exists(vendor);
 let hostPresent=false;
 try{hostPresent=exists(host)&&stat(host).isFile();}catch{}
 return {ok:true,mode:"ORIGINAL_VST3_READINESS_ONLY",
  vendorVst3Installed:vendorPresent,
  originalVst3HostBuilt:hostPresent,
  canAttemptOriginalEditor:vendorPresent&&hostPresent,
  localHardwareRequired:"NOT_YET_DETERMINED",
  hostParameterIds:"NOT_YET_ENUMERATED",
  vendorAutomationMapping:"NOT_YET_VERIFIED",
  physicalHardwareReadback:"NOT_YET_VERIFIED",
  vendorBinaryIncludedInRAW:false
 };
}
if(require.main===module){
 const result=inspect();
 console.log(JSON.stringify(result,null,2));
 if(!result.ok)process.exitCode=1;
}
module.exports={inspect,DEFAULT_HOST};
