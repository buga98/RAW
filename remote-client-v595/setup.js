"use strict";
const client=document.querySelector("#client"),go=document.querySelector("#go"),out=document.querySelector("#out");
go.onclick=async()=>{
 go.disabled=true;out.textContent="Otvaranje lokalnog RAW-a…";
 try{const r=await window.RAWV595Setup.start(client.value.trim());out.textContent=r.ok?"RAW V5.92 pokrenut.":(r.error||"Greška.");}
 catch{out.textContent="Pogreška pri pokretanju.";}
 go.disabled=false;
};
