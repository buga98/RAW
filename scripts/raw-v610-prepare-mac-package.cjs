/* RAW V610 Mac Intel pilot packaging.
 * Never overwrites the known-working V607 application name/bundle ID.
 */
"use strict";
const fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"..");
const src=path.join(root,"mac-client-v607"),dst=path.join(root,"mac-client-v610");
for(const required of ["main.cjs","app/index.html","native/editorhost.app/Contents/MacOS/editorhost","package.json"]){
 if(!fs.existsSync(path.join(src,required)))throw Error("V610_SOURCE_NOT_STAGED:"+required);
}
fs.rmSync(dst,{recursive:true,force:true});
fs.cpSync(src,dst,{recursive:true,filter:p=>!/(?:^|[\\/])(?:node_modules|dist)(?:[\\/]|$)/.test(p)});
const file=path.join(dst,"package.json");
const pkg=JSON.parse(fs.readFileSync(file,"utf8"));
pkg.name="raw-studio-mac-v610-intel";
pkg.version="6.10.0";
pkg.productName="RAW Studio V610";
pkg.description="RAW V610 private Intel Mac: original Bettermaker and local output-device test pilot";
pkg.build.appId="com.lineaplus.raw.v610.intel";
pkg.build.productName="RAW Studio V610";
pkg.build.mac.artifactName="RAW-V610-Mac-Intel-Audio-Pilot.dmg";
pkg.build.dmg.title="RAW Studio V610 Intel Pilot";
fs.writeFileSync(file,JSON.stringify(pkg,null,2)+"\n");
console.log("RAW V610 Mac staged separately; V607 bundle and product name unchanged.");
