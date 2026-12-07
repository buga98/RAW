"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {validate}=require("../raw-v597-vst3-contract.cjs");
const {createRelay}=require("../raw-v592-standalone-relay.cjs");
const {createClient}=require("../raw-v597-vst3-client.cjs");
const {runOnce}=require("../raw-v597-windows-studio-receiver.cjs");
test("raw original VST3 protocol accepts exact normalized ParamID for any control",()=>{
 assert.deepEqual(validate({id:634049235,normalized:0.607843,seq:1}),{
  id:634049235,normalized:0.607843,seq:1,source:"original-bettermaker-vst3"});
 for(const v of [{id:1,normalized:1.1,seq:1},{id:-1,normalized:0,seq:1},
  {id:2.5,normalized:0,seq:1},{id:1,normalized:0,seq:0},
  {id:1,normalized:0,seq:1,secret:"x"}])assert.equal(validate(v),null);
});
test("V597 real relay roundtrip transports any original plugin numeric parameter without units or hardware claim",async()=>{
 const clientToken="c".repeat(48),studioToken="s".repeat(48);
 const server=createRelay({clientToken,studioToken,timeoutMs:8000});
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const address="http://127.0.0.1:"+server.address().port;
 const fetcher=async(url,opts)=>{const response=await fetch(url,opts);
  return {status:response.status,data:await response.json()};};
 const sent=createClient({relayUrl:"https://example.test",clientToken,
  fetcher:(url,opts)=>fetch(url.replace("https://example.test",address),opts)});
 try{
  const received=[];
  const studio=runOnce({relayUrl:address,studioToken},
   (url,opts)=>fetcher(url,opts),{onReceive:(...args)=>received.push(args)});
  const client=sent({id:2142227116,normalized:0.5,seq:7});
  const [a,b]=await Promise.all([client,studio]);
  assert.equal(a.ok,true);assert.equal(a.received,true);assert.equal(a.verified,false);
  assert.equal(b,true);assert.match(received[0].join(" "),/vendorParamID=2142227116/);
  const unauthorized=await fetch(address+"/v592/v597/studio/next");
  assert.equal(unauthorized.status,401);
 }finally{await new Promise(resolve=>server.close(resolve));}
});
