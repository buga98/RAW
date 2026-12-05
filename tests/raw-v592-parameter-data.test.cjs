"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const http=require("node:http");
const {validate}=require("../raw-v592-parameter-contract.cjs");
const {makeAgent}=require("../raw-v592-studio-parameter-agent.cjs");
const {createClient}=require("../raw-v592-parameter-client.cjs");
const {createRelay}=require("../raw-v591-vps-control-relay.cjs");
const {runOnce}=require("../raw-v592-windows-parameter-bridge.cjs");
const clientToken="a".repeat(48),studioToken="b".repeat(48),localToken="c".repeat(48);
function command(value=2.5){return {deviceId:"bettermaker_eq",parameter:"eq1Gain",value,seq:1};}
function listen(server){return new Promise(resolve=>server.listen(0,"127.0.0.1",()=>resolve("http://127.0.0.1:"+server.address().port)));}
function close(server){return new Promise(resolve=>server.close(resolve));}
test("strict parameter protocol rejects screenshots, pointer, unknown controls, out of range values",()=>{
 assert.ok(validate(command()));
 for(const wrong of [
  {...command(),parameter:"pointer"},{...command(),value:99},{...command(),value:NaN},
  {...command(),value:2.55},{...command(),image:"base64"},{...command(),deviceId:"ngBusComp"}
 ])assert.equal(validate(wrong),null);
});
test("studio agent refuses to confirm unverified VST3 parameter writes",async()=>{
 const agent=makeAgent({token:localToken,apply:async()=>({verified:false,parameter:"eq1Gain",value:2.5})});
 const url=await listen(agent);
 try{
  const result=await fetch(url+"/v592/parameter",{method:"POST",
   headers:{authorization:"Bearer "+localToken,"content-type":"application/json"},body:JSON.stringify(command())});
  assert.equal(result.status,503);assert.equal((await result.json()).code,"VST3_READBACK_NOT_VERIFIED");
 }finally{await close(agent);}
});
test("studio agent verifies readback, orders parameter writes and forbids unauthenticated requests",async()=>{
 let called=0;
 const agent=makeAgent({token:localToken,apply:async c=>{called++;return {verified:true,parameter:c.parameter,value:c.value};}});
 const url=await listen(agent);
 try{
  const unauth=await fetch(url+"/v592/parameter",{method:"POST",body:JSON.stringify(command())});
  assert.equal(unauth.status,401);
  const auth={authorization:"Bearer "+localToken,"content-type":"application/json"};
  const result=await fetch(url+"/v592/parameter",{method:"POST",headers:auth,body:JSON.stringify(command())});
  assert.equal((await result.json()).verified,true);
  assert.equal(called,1);
 }finally{await close(agent);}
});
test("client exchanges only JSON parameter commands; fail-closed if studio does not verify",async()=>{
 const requests=[];
 const send=createClient({relayUrl:"https://raw.example.test",clientToken,
  fetcher:async(url,init)=>{requests.push({url,init});return {
   ok:true,json:async()=>({ok:true,verified:true,parameter:"eq1Gain",value:2.5,seq:1})
  };}});
 const r=await send(command());
 assert.equal(r.verified,true);assert.equal(requests.length,1);
 assert.equal(JSON.parse(requests[0].init.body).path,"/v592/parameter");
 assert.equal(requests[0].init.body.includes("frame"),false);
 const failed=createClient({relayUrl:"https://raw.example.test",clientToken,
  fetcher:async()=>({ok:true,json:async()=>({ok:true,verified:false,seq:1})})});
 assert.equal((await failed(command())).ok,false);
});
test("V591 relay accepts V592 parameter envelope and rejects unknown unsupported commands",async()=>{
 const relay=createRelay({clientToken,studioToken,timeoutMs:1000});
 const base=await listen(relay);
 try{
  const r=await fetch(base+"/v591/client/request",{method:"POST",
   headers:{authorization:"Bearer "+clientToken,"content-type":"application/json"},
   body:JSON.stringify({method:"POST",path:"/v592/parameter",payload:command()})});
  assert.equal(r.status,504); // No Studio bridge connected, but request passes schema allowlist.
  const bad=await fetch(base+"/v591/client/request",{method:"POST",
   headers:{authorization:"Bearer "+clientToken,"content-type":"application/json"},
   body:JSON.stringify({method:"POST",path:"/v592/parameter",payload:{...command(),value:123}})});
  assert.equal(bad.status,400);
 }finally{await close(relay);}
});
test("studio bridge forwards parameter-only JSON, never frame or pointer",async()=>{
 let seen=[];
 const fake=async(url,init)=>{
  seen.push({url,init});
  if(url.endsWith("/studio/next"))return {status:200,data:{job:{id:"z",method:"POST",path:"/v592/parameter",payload:command()}}};
  if(url.startsWith("http://127.0.0.1:7122"))return {status:200,data:{ok:true,verified:true,...command()}};
  return {status:200,data:{ok:true}};
 };
 assert.equal(await runOnce({relayUrl:"https://raw.example.test",studioToken,localToken},fake),true);
 assert.equal(seen.some(x=>x.url.endsWith("/v592/parameter")),true);
 assert.equal(seen.some(x=>x.url.endsWith("/frame")),false);
});
