/* Build isolated RAW V591 Windows remote client assets.
 * Keeps primary desktop-beta build, Studio Server and RAW release unchanged.
 */
"use strict";
const fs=require("node:fs"),path=require("node:path"),cp=require("node:child_process");
const root=path.resolve(__dirname,"..");
const target=path.join(root,"remote-client-v591","app");
function exec(cmd,args,cwd=root){cp.execFileSync(cmd,args,{cwd,stdio:"inherit"});}
exec(process.execPath,["scripts/raw-v537-package-desktop.mjs"]);
fs.rmSync(target,{force:true,recursive:true});
fs.cpSync(path.join(root,"desktop-beta","app"),target,{recursive:true});
const extra=[
 "raw-v591-remote-client-proxy.cjs",
 "raw-v567-remote-client.cjs","raw-v567-remote-viewer.html","raw-v567-remote-viewer.js",
 "raw-v590-electron-audio-upload.cjs","raw-v590-grant-upload-client.cjs",
 "raw-v589-send-audio.cjs","raw-v589-secure-audio-relay.cjs",
 "raw-v573-studio-session.cjs"
];
for(const filename of extra){
 const src=path.join(root,filename);
 if(!fs.existsSync(src))throw Error("MISSING_V591_CLIENT_ASSET:"+filename);
 fs.copyFileSync(src,path.join(target,filename));
}
const main=fs.readFileSync(path.join(target,"index.js"),"utf8");
if(!main.includes("RAW_V567_REMOTE_PILOT")||!main.includes('require("./raw-v567-remote-client.cjs")'))
 throw Error("REMOTE_CLIENT_MAIN_CONTRACT_MISSING");
console.log("RAW V591 isolated remote client assets staged:",fs.readdirSync(target).length);
