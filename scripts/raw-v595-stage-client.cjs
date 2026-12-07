/* RAW V595 isolated Windows installer stage: native SDK host binary packaged separately
 * as extraResources; original Bettermaker vendor VST3 NEVER copied or bundled.
 */
"use strict";
const fs=require("node:fs"),path=require("node:path"),cp=require("node:child_process");
const root=path.resolve(__dirname,".."),target=path.join(root,"remote-client-v595","app");
cp.execFileSync(process.execPath,["scripts/raw-v537-package-desktop.mjs"],{cwd:root,stdio:"inherit"});
fs.rmSync(target,{force:true,recursive:true});
fs.cpSync(path.join(root,"desktop-beta","app"),target,{recursive:true});
for(const f of [
 "raw-v592-parameter-contract.cjs","raw-v592-parameter-client.cjs","raw-v592-local-parameter-ui.js",
 "raw-v594-original-host.cjs","raw-v594-original-editor-ui.js","raw-v595-original-parameter-calibration-ui.js",
 "raw-v597-vst3-contract.cjs","raw-v597-vst3-client.cjs","raw-v597-original-vst3-live-ui.js","raw-v573-native-inventory.cjs",
 "raw-v590-electron-audio-upload.cjs","raw-v590-grant-upload-client.cjs",
 "raw-v589-send-audio.cjs","raw-v589-secure-audio-relay.cjs","raw-v573-studio-session.cjs",
 "raw-v606-private-audio-upload.cjs"
]){
 if(!fs.existsSync(path.join(root,f)))throw Error("MISSING_V595_RUNTIME:"+f);
 fs.copyFileSync(path.join(root,f),path.join(target,f));
}
// V603: remove obsolete testing UI from the shipped renderer only.
// The server transport and native VST3 parameter handling remain untouched.
const clientHtmlPath=path.join(target,"index.html");
let cleanHtml=fs.readFileSync(clientHtmlPath,"utf8");
for(const filename of [
 "raw-v592-local-parameter-ui.js",
 "raw-v595-original-parameter-calibration-ui.js",
 "raw-v596-parameter-inventory-ui.js"
]){
 const tag='<script src="'+filename+'"></script>';
 if(!cleanHtml.includes(tag))throw Error("V603_OBSOLETE_SCRIPT_ANCHOR_MISSING:"+filename);
 cleanHtml=cleanHtml.replace(tag,"");
}
if(!cleanHtml.includes('<script src="raw-v597-original-vst3-live-ui.js"></script>'))
 throw Error("V603_LIVE_TRANSPORT_SCRIPT_MISSING");
cleanHtml=cleanHtml.replace("</body>",'  <script src="raw-v603-clean-client-ui.js"></script>\\n</body>');
fs.writeFileSync(clientHtmlPath,cleanHtml,"utf8");
fs.copyFileSync(path.join(root,"raw-v603-clean-client-ui.js"),path.join(target,"raw-v603-clean-client-ui.js"));
cleanHtml=fs.readFileSync(clientHtmlPath,"utf8");
cleanHtml=cleanHtml.replace("</body>",'  <script src="raw-v606-audio-upload-ui.js"></script>\\n</body>');
fs.writeFileSync(clientHtmlPath,cleanHtml,"utf8");
fs.copyFileSync(path.join(root,"raw-v606-audio-upload-ui.js"),path.join(target,"raw-v606-audio-upload-ui.js"));
const html=fs.readFileSync(clientHtmlPath,"utf8");
const main=fs.readFileSync(path.join(target,"index.js"),"utf8");
if(!html.includes("raw-v603-clean-client-ui.js")||
 !html.includes("raw-v597-original-vst3-live-ui.js")||
 !main.includes('ipcMain.handle("raw-v594-original-vst3"'))
 throw Error("V595_ORIGINAL_HOST_UI_NOT_STAGED");
const exe=path.join(root,"remote-client-v595","native","editorhost.exe");
if(!fs.existsSync(exe)||fs.statSync(exe).size<50000)throw Error("V595_COMPILED_SDK_EDITORHOST_NOT_PRESENT");
const license=path.join(root,"remote-client-v595","native","LICENSE_Steinberg_VST3_SDK.txt");
if(!fs.existsSync(license))throw Error("V595_SDK_LICENSE_REQUIRED");
console.log("RAW V595 staged",fs.readdirSync(target).length,"client assets, VST3 SDK host",
 fs.statSync(exe).size,"bytes. NO Bettermaker vendor plugin bundled.");
