"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {EventEmitter}=require("node:events");
const {withNativeOpeningCover}=require("../raw-v584-opening-cover.cjs");
const src=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");

test("V586 releases DWM native cover in strict un-topmost > hide > destroy order",async()=>{
 const actions=[];
 class FakeWin{
  constructor(){this.dead=false;this.webContents={setWindowOpenHandler(){},on(){}};}
  async loadFile(){actions.push("load");}
  setAlwaysOnTop(v){actions.push(v?"topmost":"not-topmost");}
  showInactive(){actions.push("show");}
  hide(){actions.push("hide");}
  isDestroyed(){return this.dead;}
  destroy(){this.dead=true;actions.push("destroy");}
 }
 const display={id:1,bounds:{x:0,y:0,width:1920,height:1080}};
 const electron={BrowserWindow:FakeWin,screen:{getDisplayMatching:()=>display,getPrimaryDisplay:()=>display}};
 const owner=new EventEmitter();
 owner.getBounds=()=>({x:0,y:0,width:1400,height:900});
 owner.isDestroyed=()=>false;
 let ready=false;
 const result=await withNativeOpeningCover({
  electron,root:"C:\\RAW",owner,platform:"win32",
  pilot:{status:()=>({ok:true,deviceId:ready?"ngBusComp":null,editorReady:ready})},
  deviceId:"ngBusComp",run:async()=>{actions.push("plugin");ready=true;return {ok:true};}
 });
 assert.equal(result.ok,true);
 assert.deepEqual(actions,["load","topmost","show","plugin","not-topmost","hide","destroy"]);
 assert.equal(owner.listenerCount("closed"),0);
});
test("V586 loader never leaves DOM fullscreen surface mounted after readiness",()=>{
 const js=src("raw-v569-embedded-control-room.js");
 assert.match(js,/if\(!loadingOverlay\.isConnected\)document\.body\.appendChild\(loadingOverlay\)/);
 assert.match(js,/function closeOpeningStage\(\)\{[\s\S]*?loadingOverlay\.hidden=true;[\s\S]*?loadingOverlay\.remove\(\)/);
 assert.match(js,/finally\{\s*closeOpeningStage\(\)/);
});
test("V586 offers safe no-native-cover diagnostic without affecting plugin startup",()=>{
 const main=src("raw-v584-opening-cover.cjs");
 const launch=src("scripts/raw-v579-start-windows.ps1");
 assert.match(main,/RAW_V586_NATIVE_COVER==="0"/);
 assert.match(launch,/\[switch\]\$NoNativeCover/);
 assert.match(launch,/RAW_V586_NATIVE_COVER/);
 assert.match(src("raw-v566-native-pilot.cjs"),/windowsHide:false/);
});
