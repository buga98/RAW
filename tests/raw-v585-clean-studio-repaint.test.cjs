"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {EventEmitter}=require("node:events");
const {withNativeOpeningCover}=require("../raw-v584-opening-cover.cjs");
const src=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");

test("V585 main RAW loading overlay cannot leave backdrop blur",()=>{
 const css=src("raw-v569-embedded-control-room.css");
 const segment=css.split("#rawV583OpeningOverlay{")[1]?.split("}")[0];
 assert.ok(segment,"opening overlay CSS exists");
 assert.doesNotMatch(segment,/backdrop-filter|filter\s*:\s*blur/);
 assert.match(segment,/background:rgba\(2,8,17,\.96\)/);
});
test("V585 disposes temporary native cover immediately on success",async()=>{
 const actions=[];
 class FakeWin{
   constructor(opts){this.opts=opts;this.dead=false;this.webContents={setWindowOpenHandler(){},on(){}};}
   async loadFile(){actions.push("load");}
   setAlwaysOnTop(){}
   showInactive(){actions.push("show");}
   isDestroyed(){return this.dead;}
   destroy(){this.dead=true;actions.push("destroy");}
   close(){actions.push("unexpected-graceful-close");}
 }
 const display={id:1,bounds:{x:0,y:0,width:1920,height:1080}};
 const electron={BrowserWindow:FakeWin,screen:{getPrimaryDisplay:()=>display,getDisplayMatching:()=>display}};
 const owner=new EventEmitter();
 owner.getBounds=()=>({x:0,y:0,width:1400,height:900});
 owner.isDestroyed=()=>false;
 // Initially no editor is running. The vendor window becomes ready
 // only after it has launched, so the cover must show before the process.
 let editorReady=false;
 const response=await withNativeOpeningCover({electron,root:"C:\\RAW",owner,platform:"win32",
  pilot:{status:()=>({ok:true,deviceId:editorReady?"bettermaker":null,editorReady})},
  deviceId:"bettermaker",run:async()=>{
   actions.push("plugin");
   editorReady=true;
   return {ok:true};
  }
 });
 assert.equal(response.ok,true);
 assert.deepEqual(actions,["load","show","plugin","destroy"]);
 assert.equal(owner.listenerCount("closed"),0);
});
test("V585 studio operator mode hides labs but authorized developer opt-in remains",()=>{
 const main=src("index.js"),launcher=src("scripts/raw-v579-start-windows.ps1");
 const html=src("index.html");
 assert.match(main,/developerUiEnabled: TEST_MODE && process\.env\.RAW_V585_SHOW_DEVELOPER==="1"/);
 assert.match(launcher,/param\(\[switch\]\$Windowed,\[switch\]\$DeveloperLabs(?:,\[switch\]\$NoNativeCover)?\)/);
 assert.match(launcher,/RAW_V585_SHOW_DEVELOPER/);
 assert.match(html,/const RAW_DEVELOPER_UI_ENABLED = rawStudioRuntimeInfo\?\.developerUiEnabled === true/);
 assert.match(html,/return RAW_DEVELOPER_UI_ENABLED && TEST_MODE && developerGranted/);
 assert.match(html,/developerNav\.hidden = !allowed/);
 assert.match(html,/developerScreen\.hidden = !allowed/);
});
test("V585 explicit inventory diagnostics separate VST3 GUI readiness from audio routing",()=>{
 const panel=src("raw-v569-embedded-control-room.js");
 const flow=src("raw-v573-studio-flow.js");
 assert.match(panel,/rawV585Check/);
 assert.match(panel,/nativeCommand\("inventory"\)/);
 assert.match(panel,/nativeCommand\("status"\)/);
 assert.match(panel,/AUDIO ROUTING \/ HARDWARE NOT VERIFIED/);
 assert.doesNotMatch(flow,/Bettermaker hardware pilot confirmed/);
});
