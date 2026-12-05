/* RAW V593 original vendor Bettermaker editor launcher for Windows CLIENT.
 * NO RAW drawn replica, NO screenshot or pointer transport. This is an opt-in
 * wrapper over preexisting SDK editorhost integration (V566).
 * Requires original VST3 legally installed locally AND prebuilt editorhost.exe.
 */
"use strict";
const {inspect}=require("./raw-v593-original-vst3-readiness.cjs");
const {createPilot}=require("./raw-v566-native-pilot.cjs");
function launch({root=__dirname,platform=process.platform,check=inspect,
 pilotFactory=createPilot,env=process.env}={}){
 const readiness=check({root,platform});
 if(!readiness.ok)return {ok:false,code:readiness.code};
 if(!readiness.vendorVst3Installed)return {ok:false,code:"ORIGINAL_BETTERMAKER_PLUGIN_NOT_INSTALLED"};
 if(!readiness.originalVst3HostBuilt)return {ok:false,code:"ORIGINAL_VST3_SDK_EDITORHOST_NOT_BUILT"};
 if(env.RAW_V593_ORIGINAL_EDITOR_OPT_IN!=="1")
  return {ok:false,code:"ORIGINAL_VENDOR_EDITOR_EXPLICIT_OPT_IN_REQUIRED"};
 const pilot=pilotFactory({root,platform,env:{
  ...env,RAW_TEST_MODE:"1",RAW_V566_NATIVE_PILOT:"1",RAW_DESKTOP_BETA:"0",
  RAW_V569_BRANDED_HOST:"0"
 }});
 const launched=pilot.launch();
 if(!launched.ok)return launched;
 return {ok:true,code:"ORIGINAL_VENDOR_EDITOR_STARTED",
  hostHardwareControl:"UNVERIFIED",localPluginWithoutHardware:"UNVERIFIED",pilot};
}
if(require.main===module){
 const result=launch();
 const {pilot,...safe}=result;
 console.log(JSON.stringify(safe,null,2));
 if(!result.ok)process.exitCode=1;
 else{
  // Keep the pilot owner alive until the user deliberately exits.
  const alive=setInterval(()=>{
   if(!result.pilot.status().editorReady){clearInterval(alive);process.exitCode=1;}
  },1200);
  process.on("SIGINT",()=>{clearInterval(alive);result.pilot.stop();});
  process.on("SIGTERM",()=>{clearInterval(alive);result.pilot.stop();});
 }
}
module.exports={launch};
