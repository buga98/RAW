"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {EventEmitter}=require("node:events");
const {withNativeOpeningCover}=require("../raw-v584-opening-cover.cjs");
const source=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");

function harness(){
 const events=[],windows=[];
 class FakeBrowserWindow{
   constructor(options){this.options=options;this.destroyed=false;
     this.webContents={setWindowOpenHandler(){},on(){}};
     windows.push(this);
   }
   async loadFile(file){events.push("load:"+path.basename(file));}
   setAlwaysOnTop(){events.push("topmost");}
   showInactive(){events.push("show");}
   isDestroyed(){return this.destroyed;}
   close(){this.destroyed=true;events.push("close");}
 }
 const display={id:1,bounds:{x:0,y:0,width:1920,height:1080}};
 const electron={BrowserWindow:FakeBrowserWindow,
   screen:{getPrimaryDisplay:()=>display,getDisplayMatching:()=>display}};
 const owner=new EventEmitter();
 owner.getBounds=()=>({x:0,y:0,width:1400,height:900});
 owner.isDestroyed=()=>false;
 return {electron,owner,events,windows};
}
test("V584 covers independently launched visible EditorHost before spawning",async()=>{
 const h=harness();
 let ready=false;
 const result=await withNativeOpeningCover({
   electron:h.electron,owner:h.owner,root:"C:\\RAW",platform:"win32",
   pilot:{status:()=>({ok:true,deviceId:"bettermaker",editorReady:ready})},
   deviceId:"bettermaker",run:async()=>{h.events.push("run");ready=true;return {ok:true};}
 });
 assert.equal(result.ok,true);
 assert.ok(h.events.indexOf("show")<h.events.indexOf("run"));
 assert.equal(h.windows.length,1);
 assert.equal(h.windows[0].options.alwaysOnTop,true);
 assert.equal(h.windows[0].options.focusable,false);
 assert.equal(h.windows[0].destroyed,true);
 assert.equal(h.owner.listenerCount("closed"),0);
});
test("V584 cover closes if native launch fails",async()=>{
 const h=harness();
 const result=await withNativeOpeningCover({
   electron:h.electron,owner:h.owner,root:"C:\\RAW",platform:"win32",
   pilot:{status:()=>({ok:true,deviceId:null,editorReady:false})},
   deviceId:"ngBusComp",run:async()=>({ok:false,code:"ORIGINAL_VST3_NOT_INSTALLED"})
 });
 assert.equal(result.code,"ORIGINAL_VST3_NOT_INSTALLED");
 assert.equal(h.windows[0].destroyed,true);
});
test("V584 WesAudio centering is final and saved corner positions are opt-in only",()=>{
 const ps=source("scripts/raw-v569-brand-editorhost.ps1");
 assert.match(ps,/RAW_V584_RESTORE_WINDOW_POS -eq '1'/);
 assert.match(ps,/ShowWindowAsync\(\$hwnd,3\)/);
 assert.match(ps,/ShowWindowAsync\(\$hwnd,9\)/);
 assert.match(ps,/ShowWindowAsync\(\$hwnd,5\)/);
 assert.ok(ps.lastIndexOf("SetWindowPos(")>ps.lastIndexOf("ShowWindowAsync($hwnd,9)"));
 assert.match(ps,/for\(\$settle=0;\$settle -lt 3;\$settle\+\+\)/);
 assert.match(ps,/RAW_EDITOR_READY/);
 const main=source("raw-v566-native-pilot.cjs");
 assert.match(main,/windowsHide:false/);
 assert.match(main,/withNativeOpeningCover/);
 assert.match(main,/command==="switch"/);
});
test("V584 loader uses a separate sandboxed top-level window",()=>{
 const cover=source("raw-v584-opening-cover.cjs");
 const html=source("raw-v584-opening-cover.html");
 assert.match(cover,/sandbox:true/);
 assert.match(cover,/contextIsolation:true/);
 assert.match(cover,/nodeIntegration:false/);
 assert.match(cover,/alwaysOnTop:true/);
 assert.match(cover,/showInactive\(\)/);
 assert.match(cover,/12000/);
 assert.match(cover,/owner\?\.on\?\.\("closed"/);
 assert.match(html,/Preparing studio plugin/);
 assert.match(html,/prefers-reduced-motion/);
});
