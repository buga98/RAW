/* RAW V606 private audio transfer pilot: actual authenticated HTTPS upload
 * (not the older local-only dropzone demo). No analog capture/master claim.
 */
"use strict";
(async()=>{
 const $=id=>document.getElementById(id);
 const screen=$("upload");
 if(!screen||!window.RAWNative?.privateAudioUploadV606)return;
 let info;
 try{info=await window.RAWNative.getRuntimeInfo()}catch{return;}
 if(!info?.privateAudioUploadV606Enabled)return;
 const existing=screen.querySelector(".actions");
 const panel=document.createElement("section");
 panel.id="rawV606AudioTransfer";
 panel.style.cssText="margin:18px 0;padding:16px;border:1px solid #326477;background:#0d2435;border-radius:12px";
 const title=document.createElement("strong");title.textContent="Pošalji pjesmu u Windows Studio";
 const description=document.createElement("p");description.textContent="Privatni test stvarnog prijenosa WAV/MP3 datoteke. Maksimalno 256 MiB. Provjeravamo SHA-256; nije analogna obrada.";
 description.style.cssText="font-size:13px;color:#b1c9d4";
 const button=document.createElement("button");button.type="button";button.className="primary";
 button.textContent="Odaberi WAV/MP3 i pošalji u Studio";
 const status=document.createElement("p");status.setAttribute("role","status");status.setAttribute("aria-live","polite");status.textContent="Nijedna datoteka još nije poslana.";
 status.style.cssText="font-size:13px;color:#cbe4ef;word-break:break-word";
 panel.append(title,description,button,status);
 if(existing)existing.before(panel);else screen.append(panel);
 button.addEventListener("click",async()=>{
  button.disabled=true;status.textContent="Učitavanje datoteke i provjera prijenosa…";
  try{
   const r=await window.RAWNative.privateAudioUploadV606();
   if(r?.ok){
    status.textContent="Datoteka "+r.name+" sigurno poslana na VPS · "+
     r.bytes+" bajtova · SHA-256: "+r.sha256+
     " · Čeka preuzimanje i potvrdu Windows Studija.";
   }else if(r?.code==="CANCELLED"){
    status.textContent="Odabir datoteke otkazan.";
   }else status.textContent="Slanje nije uspjelo: "+String(r?.code||"UNKNOWN");
  }catch{status.textContent="Prijenos nije uspio · provjeri mrežu i Studio prijem";}
  finally{button.disabled=false;}
 });
})();
