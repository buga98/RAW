/* RAW V607 standalone Mac Intel client staging.
 * Keep full RAW Account, Upload, Patch Chain, Sessions and Control Room.
 * Use authentic original VST3 macOS host, no Windows editorhost.exe.
 */
"use strict";
const fs=require("node:fs"),path=require("node:path"),cp=require("node:child_process");
const root=path.resolve(__dirname,"..");
const app=path.join(root,"mac-client-v607","app");
const shellDir=path.join(root,"mac-client-v607");
for(const file of ["setup.html","setup.css","setup.js","setup-preload.cjs"]){
 const src=path.join(root,"remote-client-v595",file);
 if(!fs.existsSync(src))throw Error("V607_SETUP_SOURCE_MISSING:"+file);
 fs.copyFileSync(src,path.join(shellDir,file));
}

cp.execFileSync(process.execPath,["scripts/raw-v537-package-desktop.mjs"],{cwd:root,stdio:"inherit"});
fs.rmSync(app,{recursive:true,force:true});
fs.cpSync(path.join(root,"desktop-beta","app"),app,{recursive:true});
const runtime=[
 "raw-v592-parameter-contract.cjs","raw-v592-parameter-client.cjs",
 "raw-v597-vst3-contract.cjs","raw-v597-vst3-client.cjs",
 "raw-v594-original-host.cjs","raw-v573-native-inventory.cjs",
 "raw-v589-send-audio.cjs","raw-v589-secure-audio-relay.cjs",
 "raw-v590-electron-audio-upload.cjs","raw-v590-grant-upload-client.cjs",
 "raw-v606-private-audio-upload.cjs","raw-v573-studio-session.cjs",
 "raw-v594-original-editor-ui.js","raw-v597-original-vst3-live-ui.js",
 "raw-v603-clean-client-ui.js","raw-v606-audio-upload-ui.js",
 "raw-v609-simple-control-room.js",
 "raw-v607-mac-original-host.cjs"
];
for(const file of runtime){
 const src=path.join(root,file);
 if(!fs.existsSync(src))throw Error("MISSING_V607_ASSET:"+file);
 fs.copyFileSync(src,path.join(app,file));
}
const htmlPath=path.join(app,"index.html");
let html=fs.readFileSync(htmlPath,"utf8");
for(const file of [
 "raw-v592-local-parameter-ui.js",
 "raw-v595-original-parameter-calibration-ui.js",
 "raw-v596-parameter-inventory-ui.js"
]){
 const tag='<script src="'+file+'"></script>';
 if(!html.includes(tag))throw Error("V607_HTML_ANCHOR_MISSING:"+file);
 html=html.replace(tag,"");
}
if(!html.includes('<script src="raw-v597-original-vst3-live-ui.js"></script>'))
 throw Error("V607_TRANSPORT_MISSING");
html=html.replace("</body>",'  <script src="raw-v603-clean-client-ui.js"></script>\n  <script src="raw-v606-audio-upload-ui.js"></script>\n</body>');
fs.writeFileSync(htmlPath,html);
const mainPath=path.join(app,"index.js");
let main=fs.readFileSync(mainPath,"utf8");
const native='require("./raw-v594-original-host.cjs").createHost(';
if(!main.includes(native))throw Error("V607_ORIGINAL_HOST_ANCHOR_MISSING");
main=main.replace(native,'require("./raw-v607-mac-original-host.cjs").createHost(');
const allowed='process.platform==="win32" && TEST_MODE && process.env.RAW_V566_NATIVE_PILOT==="1"';
if(main.includes(allowed))main=main.replace(allowed,'false && TEST_MODE && process.env.RAW_V566_NATIVE_PILOT==="1"');
if(!main.includes('require("./raw-v606-private-audio-upload.cjs").register'))
 throw Error("V607_AUDIO_IPC_MISSING");
fs.writeFileSync(mainPath,main);
const nativeHost=path.join(root,"mac-client-v607","native","editorhost.app","Contents","MacOS","editorhost");
if(!fs.existsSync(nativeHost)||fs.statSync(nativeHost).size<50000)throw Error("V607_MAC_SDK_HOST_MISSING");
const license=path.join(root,"mac-client-v607","native","LICENSE_Steinberg_VST3_SDK.txt");
if(!fs.existsSync(license))throw Error("V607_STEINBERG_ATTRIBUTION_MISSING");
for(const file of ["setup.html","setup.css","setup.js","setup-preload.cjs"]){
 if(!fs.existsSync(path.join(shellDir,file)))throw Error("V607_SETUP_ASSET_NOT_STAGED:"+file);
}
console.log("RAW V607 Mac Intel staged "+fs.readdirSync(app).length+" client assets; no vendor plug-in bundled.");
