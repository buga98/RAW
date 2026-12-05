"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {createRelay}=require("../raw-v591-vps-control-relay.cjs");
const {runOnce}=require("../raw-v591-windows-outbound-bridge.cjs");
const {createClientProxy}=require("../raw-v591-remote-client-proxy.cjs");
const crypto=require("node:crypto");
const CLIENT=crypto.randomBytes(48).toString("base64url");
const STUDIO=crypto.randomBytes(48).toString("base64url");
const LOCAL=crypto.randomBytes(32).toString("base64url");
const listen=async server=>{await new Promise(r=>server.listen(0,"127.0.0.1",r));return "http://127.0.0.1:"+server.address().port;};
const close=async server=>{server.closeAllConnections?.();await new Promise(r=>server.close(r));};
test("isolated pilot refuses insecure or shared tokens",()=>{
 assert.throws(()=>createRelay({clientToken:"short",studioToken:STUDIO}),/TOKENS/);
 assert.throws(()=>createRelay({clientToken:CLIENT,studioToken:CLIENT}),/TOKENS/);
 assert.throws(()=>createClientProxy({relayUrl:"http://vps.invalid",clientToken:CLIENT,localToken:LOCAL}),/HTTPS/);
});
test("pilot forwards GET frame and POST pointer while keeping studio private",async()=>{
 const server=createRelay({clientToken:CLIENT,studioToken:STUDIO,timeoutMs:4000});
 const address=await listen(server);
 const studioFetch=async (url,options={},timeout)=>{
  const raw=String(url);
  if(raw.startsWith("http://127.0.0.1:7099/")){
   return {status:200,data:raw.endsWith("/frame")?{ok:true,frame:"mock-pixel-data"}:{ok:true,action:"verified-pilot-only"}};
  }
  const response=await fetch(raw.replace("https://relay.example",address),{...options,signal:AbortSignal.timeout(timeout)});
  return {status:response.status,data:await response.json()};
 };
 try{
  const unauthorized=await fetch(address+"/v591/studio/next");
  assert.equal(unauthorized.status,401);
  const invalid=await fetch(address+"/v591/client/request",{method:"POST",
   headers:{authorization:"Bearer "+CLIENT,"content-type":"application/json"},
   body:JSON.stringify({method:"POST",path:"/arbitrary",payload:{}})});
  assert.equal(invalid.status,400);
  const proxy=createClientProxy({relayUrl:"https://relay.example",clientToken:CLIENT,localToken:LOCAL,
   fetcher:async(url,options)=>fetch(String(url).replace("https://relay.example",address),options)});
  const proxyAddr=await listen(proxy);
  try{
   for(const action of [{method:"GET",path:"/frame"},{method:"POST",path:"/pointer",body:JSON.stringify({action:"down",x:0.3,y:0.4})}]){
    const headers={authorization:"Bearer "+LOCAL};
    if(action.body)headers["content-type"]="application/json";
    const responsePromise=fetch(proxyAddr+action.path,{method:action.method,headers,body:action.body}).then(async r=>({status:r.status,data:await r.json()}));
    await new Promise(r=>setTimeout(r,40));
    assert.equal(await runOnce({url:"https://relay.example",token:STUDIO,local:LOCAL},{fetcher:studioFetch}),true);
    const result=await responsePromise;
    assert.equal(result.status,200);
    assert.equal(result.data.ok,true);
   }
   const noAuth=await fetch(proxyAddr+"/frame");
   assert.equal(noAuth.status,401);
  }finally{await close(proxy);}
 }finally{await close(server);}
});
