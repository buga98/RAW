"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {validToken,authorized,pointerPayload,makeServer}=require("../raw-v567-studio-server.cjs");
const client=require("../raw-v567-remote-client.cjs");
const token="RAWv567_testing_token_0123456789abcdef";
const env={RAW_TEST_MODE:"1",RAW_V567_REMOTE_PILOT:"1",RAW_V567_TOKEN:token};
test("secret and authorization are mandatory, constant-time checked",()=>{
 assert.equal(validToken(token),true);
 assert.equal(validToken("short"),false);
 assert.equal(authorized("Bearer "+token,token),true);
 assert.equal(authorized("Bearer something-else-012345678901234567",token),false);
});
test("studio pointer actions are strictly bounded and allowlisted",()=>{
 assert.deepEqual(pointerPayload({action:"down",x:0.25,y:1}),{action:"down",x:"0.25000",y:"1.00000"});
 for(const p of [{action:"key",x:0,y:0},{action:"move",x:-1,y:0},{action:"move",x:NaN,y:1},{action:"up",x:"0.5",y:0.5}])
  assert.equal(pointerPayload(p),null);
});
test("remote client requires opt-in and accepts only constrained commands",()=>{
 assert.equal(client.allowed(env),true);
 assert.equal(client.allowed({...env,RAW_DESKTOP_BETA:"1"}),false);
 assert.equal(client.allowed({RAW_TEST_MODE:"1"}),false);
 assert.deepEqual(client.commandPayload({kind:"frame"}),{method:"GET",path:"/frame"});
 assert.equal(client.commandPayload({kind:"pointer",action:"key",x:0.1,y:0.1}),null);
});
test("remote viewer never controls an arbitrary URL",async()=>{
 let destination="";
 const result=await client.request({kind:"status"},{env,fetchImpl:async(url,options)=>{
   destination=url;assert.equal(options.headers.Authorization,"Bearer "+token);
   return {ok:true,json:async()=>({ok:true,service:"test",mode:"LOCAL_TEST"})};
 }});
 assert.equal(destination,"http://127.0.0.1:7099/status");assert.equal(result.ok,true);
});
test("studio HTTP service refuses unauthenticated access and serves frames only with token",async()=>{
 const server=makeServer({token,invoke:async(script,action)=>{
   if(action==="frame")return {width:650,height:400,image:"abc"};
   return {ok:true,action};
 }});
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 try{
   const url="http://127.0.0.1:"+server.address().port;
   let response=await fetch(url+"/frame");
   assert.equal(response.status,401);
   response=await fetch(url+"/frame",{headers:{Authorization:"Bearer "+token}});
   assert.equal(response.status,200);
   assert.equal((await response.json()).width,650);
   response=await fetch(url+"/pointer",{method:"POST",
     headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
     body:JSON.stringify({action:"key",x:.5,y:.5})});
   assert.equal(response.status,400);
 }finally{await new Promise(resolve=>server.close(resolve));}
});
