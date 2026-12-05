/* Stage independent RAW V592 local-first Windows app. V591 installation untouched. */
"use strict";
const fs=require("node:fs"),path=require("node:path"),cp=require("node:child_process");
const root=path.resolve(__dirname,".."),target=path.join(root,"remote-client-v592","app");
cp.execFileSync(process.execPath,["scripts/raw-v537-package-desktop.mjs"],{cwd:root,stdio:"inherit"});
fs.rmSync(target,{force:true,recursive:true});
fs.cpSync(path.join(root,"desktop-beta","app"),target,{recursive:true});
for(const f of [
 "raw-v592-parameter-contract.cjs","raw-v592-parameter-client.cjs",
 "raw-v592-local-parameter-ui.js",
 "raw-v590-electron-audio-upload.cjs","raw-v590-grant-upload-client.cjs",
 "raw-v589-send-audio.cjs","raw-v589-secure-audio-relay.cjs",
 "raw-v573-studio-session.cjs"
]){
 if(!fs.existsSync(path.join(root,f)))throw Error("MISSING_V592_RUNTIME:"+f);
 fs.copyFileSync(path.join(root,f),path.join(target,f));
}
const html=fs.readFileSync(path.join(target,"index.html"),"utf8");
const main=fs.readFileSync(path.join(target,"index.js"),"utf8");
if(!html.includes("raw-v592-local-parameter-ui.js")||
 !main.includes('ipcMain.handle("raw-v592-parameter-command"'))
 throw Error("V592_LOCAL_PARAMETER_UI_NOT_STAGED");
console.log("RAW V592 stage OK:",fs.readdirSync(target).length,"client assets, no screenshot proxy");
