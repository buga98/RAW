"use strict";
(()=>{
const image=document.getElementById("image"),placeholder=document.getElementById("placeholder");
const status=document.getElementById("connection");
let connected=false,poll=null,fetching=false,down=false,lastMove=0,lastPoint={x:0.5,y:0.5};
function setStatus(message){status.textContent=message;}
function stop(){
 connected=false;
 if(poll!==null){clearInterval(poll);poll=null;}
 if(down){down=false;void sendPointer("up",lastPoint.x,lastPoint.y);}
 setStatus("Disconnected");
}
async function request(payload){
 if(!window.RAWNative?.remoteV567)return {ok:false,code:"RAW_V567_BRIDGE_MISSING"};
 return window.RAWNative.remoteV567(payload);
}
async function getFrame(){
 if(!connected||fetching)return;
 fetching=true;
 try{
   const result=await request({kind:"frame"});
   if(!connected)return;
   if(!result.ok){setStatus(result.code||"Studio unavailable");return;}
   image.src="data:image/jpeg;base64,"+result.image;
   image.style.display="inline-block";
   placeholder.style.display="none";
   setStatus("Connected · live native editor");
 }catch{setStatus("FRAME_ERROR");}finally{fetching=false;}
}
async function connect(){
 stop();
 const result=await request({kind:"status"});
 if(!result.ok){setStatus(result.code||"Cannot connect");return;}
 connected=true;
 setStatus("Connected · loading editor…");
 await getFrame();
 poll=setInterval(getFrame,450);
}
function coords(event){
 const rect=image.getBoundingClientRect();
 return {x:Math.min(1,Math.max(0,(event.clientX-rect.left)/rect.width)),
         y:Math.min(1,Math.max(0,(event.clientY-rect.top)/rect.height))};
}
async function sendPointer(action,x,y){
 try{
   const result=await request({kind:"pointer",action,x,y});
   if(!result.ok){setStatus("Pointer: "+result.code);}
 }catch{setStatus("POINTER_CONNECTION_FAILED");}
}
image.addEventListener("pointerdown",event=>{
 if(!connected||event.button!==0)return;
 down=true;image.setPointerCapture(event.pointerId);
 const p=coords(event);lastPoint=p;void sendPointer("down",p.x,p.y);
 event.preventDefault();
});
image.addEventListener("pointermove",event=>{
 if(!down||!connected)return;
 const now=performance.now();if(now-lastMove<120)return;
 lastMove=now;const p=coords(event);lastPoint=p;void sendPointer("move",p.x,p.y);
});
function endDrag(event){
 if(!down)return;
 down=false;const p=coords(event);lastPoint=p;void sendPointer("up",p.x,p.y);
 try{image.releasePointerCapture(event.pointerId);}catch{}
}
image.addEventListener("pointerup",endDrag);
image.addEventListener("pointercancel",endDrag);
window.addEventListener("blur",()=>{if(down){down=false;void sendPointer("up",lastPoint.x,lastPoint.y);}});
window.addEventListener("beforeunload",stop);
document.getElementById("connect").addEventListener("click",connect);
document.getElementById("stop").addEventListener("click",stop);
})();
