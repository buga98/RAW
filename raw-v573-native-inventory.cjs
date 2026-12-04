/* RAW V5.73 read-only VST3 installation inventory, never hardware confirmation.
 * Scan only the installed VST3 root and surface IDs/booleans, not local file paths.
 */
"use strict";
const fs=require("node:fs");
const path=require("node:path");
const DEFAULT_ROOT="C:\\Program Files\\Common Files\\VST3";
const IDS=Object.freeze(["bettermaker","ngBusComp","ngTubeComp"]);
function classify(name){
 const n=String(name).toLowerCase();
 if(n.includes("ngbuscomp")||n.includes("ngbus_compressor"))return "ngBusComp";
 if(n.includes("ngtubecomp")||n.includes("ngtube_comp"))return "ngTubeComp";
 if(n.includes("bettermaker")||n.includes("masteringequalizer"))return "bettermaker";
 return null;
}
function scan({root=DEFAULT_ROOT,fsImpl=fs,maxVisited=2000}={}){
 const found=new Set();
 const pending=[{dir:root,depth:0}];let visited=0;
 while(pending.length&&visited<maxVisited){
   const {dir,depth}=pending.pop();
   let entries;
   try{entries=fsImpl.readdirSync(dir,{withFileTypes:true});}
   catch{continue;}
   for(const entry of entries){
     if(++visited>maxVisited)break;
     if(!entry.isDirectory()&&!entry.isFile())continue;
     const name=entry.name;
     if(/\.vst3$/i.test(name)){
       const id=classify(name)||classify(dir);
       if(id)found.add(id);
       // Windows VST3 bundle may be a .vst3 directory; don't traverse binaries.
       continue;
     }
     if(entry.isDirectory()&&depth<6&&!entry.isSymbolicLink()){
       pending.push({dir:path.join(dir,name),depth:depth+1});
     }
   }
 }
 return {
   source:"LOCAL_WINDOWS_VST3_INSTALLATION_SCAN",
   devices:IDS.map(id=>({id,originalVst3Installed:found.has(id),
     hardwareConnected:"not-determined-by-file-scan",
     analogAudioRouting:"not-determined-by-file-scan"})),
   scannedEntries:visited,
   truncated:visited>=maxVisited
 };
}
function findOriginalVst3(id,{root=DEFAULT_ROOT,fsImpl=fs,maxVisited=2000}={}){
 if(!IDS.includes(id))return null;
 const pending=[{dir:root,depth:0}];let visited=0;
 while(pending.length&&visited<maxVisited){
   const {dir,depth}=pending.pop();
   let entries;
   try{entries=fsImpl.readdirSync(dir,{withFileTypes:true});}catch{continue;}
   for(const e of entries){
     if(++visited>maxVisited)break;
     if(!e.isDirectory()&&!e.isFile())continue;
     const full=path.join(dir,e.name);
     if(/\.vst3$/i.test(e.name)){
       if((classify(e.name)||classify(dir))===id)return full;
       continue;
     }
     if(e.isDirectory()&&depth<6&&!e.isSymbolicLink())
       pending.push({dir:full,depth:depth+1});
   }
 }
 return null;
}
module.exports={DEFAULT_ROOT,IDS,classify,scan,findOriginalVst3};
