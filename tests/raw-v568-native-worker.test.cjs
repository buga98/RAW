"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {EventEmitter}=require("node:events");
const {PassThrough}=require("node:stream");
const {createNativeWorker}=require("../raw-v568-native-worker.cjs");

function fakeSpawnFactory(){
 let starts=0;let commands=[];
 function spawn(){
   starts++;
   const p=new EventEmitter();
   p.stdout=new PassThrough();p.stderr=new PassThrough();
   p.stdin=new PassThrough();
   p.stdin.setEncoding("utf8");
   let buffer="";
   p.stdin.on("data",chunk=>{
     buffer+=chunk;
     while(buffer.includes("\n")){
       const i=buffer.indexOf("\n");
       const line=buffer.slice(0,i);buffer=buffer.slice(i+1);
       const input=JSON.parse(line);
       commands.push(input.action);
       p.stdout.write(JSON.stringify(input.action==="frame"
         ?{ok:true,width:640,height:400,image:"abc"}:{ok:true,action:input.action})+"\n");
     }
   });
   p.kill=()=>{p.emit("exit",0);return true;};
   return p;
 }
 return {spawn,counts:()=>({starts,commands})};
}
test("V568 worker rejects non-plugin actions and out-of-range pointer values",async()=>{
 const stub=fakeSpawnFactory();
 const worker=createNativeWorker({spawnImpl:stub.spawn});
 await assert.rejects(worker.invoke("","keyboard",0,0),/INVALID_WORKER_ACTION/);
 await assert.rejects(worker.invoke("","down",2,0),/INVALID_WORKER_COORDINATES/);
 assert.equal(stub.counts().starts,0);
 worker.close();
});
test("V568 keeps one native worker and handles frame/down/move/up in order",async()=>{
 const stub=fakeSpawnFactory();
 const worker=createNativeWorker({spawnImpl:stub.spawn});
 const results=await Promise.all([
   worker.invoke("","frame"),
   worker.invoke("","down",0.2,0.3),
   worker.invoke("","move",0.3,0.4),
   worker.invoke("","up",0.3,0.4)
 ]);
 assert.equal(results[0].width,640);
 assert.equal(results[3].action,"up");
 assert.deepEqual(stub.counts(),{starts:1,commands:["frame","down","move","up"]});
 worker.close();
 await assert.rejects(worker.invoke("","frame"),/NATIVE_WORKER_CLOSED/);
});
