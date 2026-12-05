"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {validate}=require("../raw-v592-parameter-contract.cjs");
const {createRelay}=require("../raw-v592-standalone-relay.cjs");
const {createClient}=require("../raw-v592-parameter-client.cjs");
const {runOnce}=require("../raw-v592-windows-parameter-bridge.cjs");
const clientToken="a".repeat(48),studioToken="b".repeat(48);
const command=(value=2.5)=>({deviceId:"bettermaker_eq",parameter:"eq1Gain",value,seq:1});
async function listen(s){return new Promise(resolve=>s.listen(0,"127.0.0.1",()=>resolve("http://127.0.0.1:"+s.address().port)));}
async function close(s){return new Promise(resolve=>s.close(resolve));}
test("allowlisted Bettermaker EQ1 numbers only; no images or pointers",()=>{
 assert.ok(validate(command()));
 for(const wrong of [
  {...command(),parameter:"pointer"},{...command(),value:99},{...command(),value:2.55},
  {...command(),image:"image/png"},{...command(),deviceId:"ngbuscomp"}
 ])assert.equal(validate(wrong),null);
});
test("V592 client sends bare numeric JSON and requires matching Windows confirmation",async()=>{
 const sent=[];
 const send=createClient({relayUrl:"https://raw.example.test",clientToken,
  fetcher:async(url,opts)=>{sent.push({url,opts});return {
   ok:true,json:async()=>({ok:true,received:true,verified:false,...command()})
  };}});
 const result=await send(command());
 assert.equal(result.ok,true);assert.equal(result.received,true);assert.equal(result.verified,false);
 assert.equal(sent[0].url,"https://raw.example.test/v592/client/command");
 assert.deepEqual(JSON.parse(sent[0].opts.body),command());
 assert.equal(sent[0].opts.body.includes("frame"),false);
 const wrong=createClient({relayUrl:"https://raw.example.test",clientToken,
  fetcher:async()=>({ok:true,json:async()=>({ok:true,received:true,...command(4)})})});
 assert.equal((await wrong(command())).ok,false);
});
test("V592 Windows receiver only logs numeric data and acknowledges RECEIVED without hardware claim",async()=>{
 const seen=[],requests=[];
 const fake=async(url,init)=>{
  requests.push(url);
  if(url.endsWith("/studio/next"))return {status:200,data:{job:{id:"job-1",command:command()}}};
  if(url.endsWith("/studio/reply")){
   const posted=JSON.parse(init.body);
   assert.equal(posted.status,202);
   assert.equal(posted.body.received,true);
   assert.equal(posted.body.verified,false);
   return {status:200,data:{ok:true}};
  }
  throw Error("Unexpected URL");
 };
 assert.equal(await runOnce({relayUrl:"https://raw.example.test",studioToken},fake,{onReceive:(...parts)=>seen.push(parts)}),true);
 assert.equal(seen.length,1);assert.equal(seen[0][0],"RAW_V592_RECEIVED");
 assert.equal(seen[0][3],"eq1Gain");assert.equal(seen[0][4],2.5);
 assert.equal(requests.some(url=>/frame|pointer|image/.test(url)),false);
});
test("actual localhost relay → Windows poller → data client completes without frames",async()=>{
 const relay=createRelay({clientToken,studioToken,timeoutMs:3000});
 const base=await listen(relay);
 const requests=[];
 const proxyFetch=async(url,opts)=>fetch(url.replace("https://raw.example.test",base),opts);
 const fetcher=async(url,opts,ms=25000)=>{
  const response=await proxyFetch(url,{...opts,signal:AbortSignal.timeout(ms)});
  return {status:response.status,data:await response.json()};
 };
 const client=createClient({relayUrl:"https://raw.example.test",clientToken,fetcher:proxyFetch});
 const seen=[];
 try{
  const studio=runOnce({relayUrl:"https://raw.example.test",studioToken},fetcher,{onReceive:(...v)=>seen.push(v)});
  const sent=client(command());
  const [delivered,accepted]=await Promise.all([studio,sent]);
  assert.equal(delivered,true);
  assert.equal(accepted.ok,true);assert.equal(accepted.received,true);assert.equal(accepted.verified,false);
  assert.equal(seen.length,1);assert.equal(seen[0][4],2.5);
  const bad=await fetch(base+"/v592/client/command",{method:"POST",
   headers:{authorization:"Bearer "+clientToken,"content-type":"application/json"},
   body:JSON.stringify({action:"pointer",x:.5,y:.5})});
  assert.equal(bad.status,400);
  const unauth=await fetch(base+"/v592/studio/next");
  assert.equal(unauth.status,401);
 }finally{await close(relay);}
});
