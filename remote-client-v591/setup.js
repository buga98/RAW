"use strict";
const client=document.querySelector("#client"),local=document.querySelector("#local"),go=document.querySelector("#go"),out=document.querySelector("#out");
go.onclick=async()=>{
 go.disabled=true;out.textContent="Pokretanje RAW Clienta…";
 try{
  const result=await window.RAWV591Setup.start(client.value.trim(),local.value.trim());
  out.textContent=result.ok?"RAW Client se otvara.":(result.error||"Povezivanje nije uspjelo.");
 }catch{out.textContent="Pogreška pri pokretanju.";}
 go.disabled=false;
};