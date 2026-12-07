/* RAW V607 macOS Intel original vendor VST3 host.
 * Local licensed vendor install only: no vendor binary bundled or remote screen.
 * Captures real parameter edits from official Steinberg SDK EditorHost.
 */
"use strict";
const fs=require("node:fs"),path=require("node:path"),cp=require("node:child_process");
const roots=["/Library/Audio/Plug-Ins/VST3",path.join(require("node:os").homedir(),"Library/Audio/Plug-Ins/VST3")];
function pluginPath({exists=fs.existsSync,readdir=fs.readdirSync}={}){
 for(const root of roots){
  const pending=[{dir:root,depth:0}];let visited=0;
  while(pending.length&&visited++<1500){
   const {dir,depth}=pending.pop();let entries;
   try{entries=readdir(dir,{withFileTypes:true})}catch{continue}
   for(const e of entries){
    if(e.isSymbolicLink())continue;
    const full=path.join(dir,e.name);
    if(/\.vst3$/i.test(e.name)){
     if(/bettermaker|masteringequalizer/i.test(full)&&e.isDirectory()&&exists(full))return full;
     continue;
    }
    if(e.isDirectory()&&depth<6)pending.push({dir:full,depth:depth+1});
   }
  }
 }
 return null;
}
function createHost({resources=process.resourcesPath,platform=process.platform,
 exists=fs.existsSync,find=pluginPath,spawn=cp.spawn,onEdit=null,onParameter=null}={}){
 let child=null,buffer="";
 const host=path.join(resources,"native","editorhost.app","Contents","MacOS","editorhost");
 function status(){
  const plugin=platform==="darwin"?find({exists}):null;
  const hostIncluded=platform==="darwin"&&exists(host);
  return {ok:true,hostIncluded,vendorPluginInstalled:!!plugin,
   ready:hostIncluded&&!!plugin,running:!!(child&&child.exitCode===null&&!child.killed),
   originalVendorGui:true,parameterAutomationConnected:false,hardwareVerified:false};
 }
 function open(){
  if(platform!=="darwin")return {ok:false,code:"MACOS_ONLY"};
  if(!exists(host))return {ok:false,code:"EDITORHOST_NOT_BUNDLED"};
  const plugin=find({exists});
  if(!plugin)return {ok:false,code:"INSTALL_OFFICIAL_BETTERMAKER_MAC_VST3"};
  if(child&&child.exitCode===null&&!child.killed)return {ok:true,code:"ORIGINAL_EDITOR_ALREADY_OPEN"};
  try{
   child=spawn(host,["--componentHandler",plugin],{shell:false,stdio:["ignore","pipe","ignore"]});
   buffer="";
   child.on("error",()=>{child=null});
   child.stdout?.on("data",chunk=>{
    buffer+=String(chunk);
    if(buffer.length>32768)buffer=buffer.slice(-4096);
    let at;
    while((at=buffer.indexOf("\n"))>=0){
     const line=buffer.slice(0,at).trim();buffer=buffer.slice(at+1);
     const meta=/^RAW_V596_PARAM (\d{1,10}) (\d+) (\d+) (\d+(?:\.\d+)?) (.{1,128})$/.exec(line);
     if(meta&&onParameter){
      const p={id:Number(meta[1]),stepCount:Number(meta[2]),flags:Number(meta[3]),
       defaultNormalized:Number(meta[4]),title:meta[5].replace(/_/g," ")};
      if(Number.isSafeInteger(p.id)&&p.id>=0&&p.id<=0xffffffff&&
         Number.isSafeInteger(p.stepCount)&&Number.isFinite(p.defaultNormalized))
        try{onParameter(p)}catch{}
     }
     const edit=/^RAW_V595_EDIT (\d{1,10}) (\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?(?:e[+-]?\d+)?)$/i.exec(line);
     if(edit&&onEdit){
      const e={id:Number(edit[1]),normalized:Number(edit[2]),plain:Number(edit[3])};
      if(Number.isSafeInteger(e.id)&&e.id>=0&&e.id<=0xffffffff&&
         Number.isFinite(e.normalized)&&e.normalized>=0&&e.normalized<=1&&Number.isFinite(e.plain))
       try{onEdit(e)}catch{}
     }
    }
   });
   return {ok:true,code:"ORIGINAL_MAC_VENDOR_EDITOR_STARTED_HARDWARE_NOT_VERIFIED"};
  }catch{return {ok:false,code:"MAC_EDITORHOST_START_FAILED"}}
 }
 function close(){
  if(!child)return {ok:true,code:"NOT_RUNNING"};
  try{child.kill();child=null;return {ok:true,code:"STOP_REQUESTED"}}catch{return {ok:false,code:"STOP_FAILED"}}
 }
 return {status,open,close};
}
module.exports={pluginPath,createHost};
