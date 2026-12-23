/* RAW V610 WebRTC receive-only audio pilot.
 * Requires explicitly configured authenticated signaling. NO microphone
 * capture, NO analog audio assertion, NO STUN/TURN outside supplied policy.
 * Does not touch V597 Bettermaker command transport.
 */
"use strict";
(()=>{
 const ICE_TIMEOUT=12000;
 async function waitIce(pc){
   if(pc.iceGatheringState==="complete")return;
   await new Promise((resolve,reject)=>{
     const timer=setTimeout(()=>{cleanup();reject(Error("ICE_GATHER_TIMEOUT"));},ICE_TIMEOUT);
     function done(){if(pc.iceGatheringState==="complete"){cleanup();resolve();}}
     function cleanup(){clearTimeout(timer);pc.removeEventListener("icegatheringstatechange",done);}
     pc.addEventListener("icegatheringstatechange",done);done();
   });
 }
 async function start({negotiate,audioElement,setOutput,onStatus=()=>{}}={}){
   if(typeof negotiate!=="function"||!audioElement||typeof setOutput!=="function")throw Error("INVALID_LIVE_ADAPTER");
   if(typeof RTCPeerConnection!=="function")throw Error("WEBRTC_UNAVAILABLE");
   const pc=new RTCPeerConnection({iceServers:[]});
   let stopped=false,received=false;
   const stream=new MediaStream();
   const notify=message=>{if(!stopped)onStatus(message);};
   pc.addEventListener("track",event=>{
     if(stopped||event.track.kind!=="audio")return;
     received=true;stream.addTrack(event.track);
     audioElement.srcObject=stream;
     Promise.resolve().then(setOutput).then(()=>audioElement.play()).then(
       ()=>notify("Live audio signal primljen · preslušavanje aktivno."),
       ()=>notify("Signal postoji, ali reprodukcija nije dopuštena. Provjeri audio izlaz.")
     );
   });
   pc.addEventListener("connectionstatechange",()=>{
     if(stopped)return;
     if(pc.connectionState==="failed"||pc.connectionState==="disconnected"){
       notify("Live veza je prekinuta — audio se ne može pouzdano slušati.");
     }
   });
   const stop=()=>{
     if(stopped)return;
     stopped=true;audioElement.pause();audioElement.srcObject=null;
     stream.getTracks().forEach(t=>{try{t.stop()}catch{}});
     pc.close();
   };
   try{
     pc.addTransceiver("audio",{direction:"recvonly"});
     const offer=await pc.createOffer();await pc.setLocalDescription(offer);
     await waitIce(pc);
     const local=pc.localDescription;
     if(local?.type!=="offer"||typeof local.sdp!=="string")throw Error("INVALID_LOCAL_OFFER");
     const result=await negotiate({type:"offer",sdp:local.sdp});
     if(!result?.ok||result?.answer?.type!=="answer"||typeof result.answer.sdp!=="string")
       throw Error("STUDIO_SIGNALING_"+String(result?.code||"NOT_READY"));
     await pc.setRemoteDescription(result.answer);
     notify(received?"Live audio dolazi.":"WebRTC uspostavljen; čeka se prvi audio kanal.");
     return {stop,isReceiving:()=>received,connectionState:()=>pc.connectionState};
   }catch(error){stop();throw error;}
 }
 window.RAWLiveMonitorV610=Object.freeze({start});
})();
