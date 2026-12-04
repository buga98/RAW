/* RAW V5.90 standalone VPS secure audio-admission service.
 * Requires firebase-admin on this trusted server. Never bundle into Mac/Win app.
 */
"use strict";
const path=require("node:path");
const {makeRelay}=require("./raw-v589-secure-audio-relay.cjs");
const {createLeaseGrants}=require("./raw-v590-lease-grants.cjs");
const {createFirebaseLeaseProviders}=require("./raw-v590-firebase-admin-adapter.cjs");
function startFromEnv(env=process.env,{admin}={}){
 const studioId=env.RAW_V590_STUDIO_ID;
 const studioSecret=env.RAW_V590_STUDIO_TOKEN;
 const projectId=env.RAW_V590_FIREBASE_PROJECT;
 const storageDir=env.RAW_V590_STORAGE_DIR;
 if(!storageDir||!path.isAbsolute(storageDir))throw Error("ABSOLUTE_STORAGE_DIR_REQUIRED");
 if(!admin){
  try{admin=require("firebase-admin");}
  catch{throw Error("FIREBASE_ADMIN_DEPENDENCY_REQUIRED_ON_VPS");}
 }
 const providers=createFirebaseLeaseProviders({admin,projectId,studioId});
 const access=createLeaseGrants({...providers,studioSecret,studioId});
 const relay=makeRelay({storageDir,access});
 // No listening on public interfaces. Nginx enforces TLS in front of this.
 relay.server.listen(7090,"127.0.0.1",()=>
  console.log("RAW V590 lease-gated audio service: 127.0.0.1:7090 (TLS reverse proxy required)"));
 return {server:relay.server,access};
}
if(require.main===module){
 try{startFromEnv();}
 catch(e){console.error("RAW_V590_START_FAILED:",e.message);process.exitCode=1;}
}
module.exports={startFromEnv};
