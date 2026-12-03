// RAW V5.64: READ-ONLY Windows Bettermaker plugin preflight.
// Does not load VST DLLs, start a host, contact hardware, or alter the repo.
import {statSync,openSync,readSync,closeSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {resolve} from "node:path";

export const BETTERMAKER_VST3 = String.raw`C:\Program Files\Common Files\VST3\Bettermaker\MasteringEqualizer.vst3`;
export const BETTERMAKER_VST2 = String.raw`C:\Program Files\Steinberg\VstPlugins\bettermaker\MasteringEqualizer.dll`;

export function inspectPluginFile(path, {stat=statSync,readHeader=defaultReadHeader}={}){
  try{
    const info=stat(path);
    if(!info.isFile()&&!info.isDirectory())return {path,exists:true,usable:false,kind:"unknown",reason:"UNSUPPORTED_FS_ENTRY"};
    if(info.isDirectory())return {path,exists:true,usable:false,kind:"directory",reason:"VST3_BUNDLE_DIRECTORY_REQUIRES_NATIVE_INSPECTION"};
    if(info.size===0)return {path,exists:true,usable:false,kind:"file",reason:"EMPTY_BINARY"};
    const header=readHeader(path);
    const pe=header?.[0]===0x4d&&header?.[1]===0x5a;
    return {path,exists:true,usable:pe,kind:"file",bytes:info.size,portableExecutableHeader:pe,
      reason:pe?"PE_HEADER_FOUND_NOT_HOST_VERIFIED":"UNEXPECTED_BINARY_HEADER"};
  }catch(e){
    if(e?.code==="ENOENT")return {path,exists:false,usable:false,kind:"missing",reason:"NOT_INSTALLED_AT_EXPECTED_PATH"};
    return {path,exists:false,usable:false,kind:"error",reason:"INSPECTION_FAILED",errorCode:e?.code||"UNKNOWN"};
  }
}

function defaultReadHeader(path){
  const fd=openSync(path,"r"),bytes=Buffer.alloc(2);
  try{const length=readSync(fd,bytes,0,2,0);return bytes.subarray(0,length);}
  finally{closeSync(fd);}
}

export function inspectBettermaker({platform=process.platform,vst3Path=BETTERMAKER_VST3,vst2Path=BETTERMAKER_VST2,inspector=inspectPluginFile}={}){
  const supported=platform==="win32";
  const vst3=supported?inspector(vst3Path):{path:vst3Path,exists:null,usable:false,reason:"RUN_ON_WINDOWS"};
  const vst2=supported?inspector(vst2Path):{path:vst2Path,exists:null,usable:false,reason:"RUN_ON_WINDOWS"};
  return {
    version:"V5.64",mode:"READ_ONLY_PLUGIN_PREFLIGHT",
    platform,studioWindows:supported,
    vst3,vst2,
    vst3BinaryLocated:Boolean(vst3.usable),
    nativeHostImplemented:false,
    originalEditorVerifiedInRAW:false,
    physicalHardwareVerifiedByThisScript:false,
    next:supported&&vst3.usable
      ?"NATIVE_VST3_HOST_IMPLEMENTATION_REQUIRED"
      :"WINDOWS_OR_VST3_INSTALLATION_REQUIRED"
  };
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const report=inspectBettermaker();
  console.log(JSON.stringify(report,null,2));
  if(!report.vst3BinaryLocated)process.exitCode=2;
}
