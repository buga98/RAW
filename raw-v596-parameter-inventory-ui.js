/* V596: local native VST3 parameter discovery. Read-only diagnostics.
 * Displays every parameter emitted by the official SDK controller and tracks
 * real original-plugin edits without guessing identities or sending unsafe commands.
 */
(()=>{
"use strict";
if(!window.RAWNative?.onOriginalVst3Parameter||!window.RAWNative?.onOriginalVst3Edit)return;
const host=document.getElementById("rawV594OriginalEditor");if(!host)return;
const section=document.createElement("section");
section.style.cssText="margin-top:12px;padding:12px;border:1px solid #61899b;border-radius:10px";
const head=document.createElement("strong");head.textContent="V596 · INVENTURA SVIH ORIGINALNIH VST3 PARAMETARA";
const note=document.createElement("p");note.style.cssText="font-size:12px;color:#b1c9d4";
note.textContent="Otvorite originalni Bettermaker. RAW prikazuje parametre koje prijavljuje vendor VST3 kontroler i njihove stvarne promjene. Ovo je dijagnostika: svi ParamID-jevi se očitavaju lokalno, ali ne šalju se automatski fizičkom uređaju.";
const counter=document.createElement("p");counter.setAttribute("role","status");
const field=document.createElement("textarea");field.readOnly=true;field.rows=12;
field.style.cssText="width:100%;resize:vertical;background:#0b1521;color:#d4ede8;border:1px solid #507586;border-radius:6px;padding:8px;font:12px Consolas,monospace";
const copy=document.createElement("button");copy.type="button";copy.textContent="OZNAČI INVENTURU ZA KOPIRANJE";
copy.style.cssText="padding:8px;border-radius:6px;margin-top:8px;background:#1aab98;border:0;color:#09171b;cursor:pointer";
const table=new Map(),edits=new Map();let total=0;
function refresh(){
 const rows=[...table.values()].sort((a,b)=>a.id-b.id);
 counter.textContent="Pronađeno "+rows.length+" VST3 parametara · "+edits.size+" promijenjenih ParamID-jeva · "+total+" događaja. Podaci su lokalni.";
 field.value="ParamID\tName\tStepCount\tDefaultNormalized\tLastNormalized\tLastPlain\tEditCount\n"+
  rows.map(p=>{const edit=edits.get(p.id);
   return [p.id,p.title,p.stepCount,p.defaultNormalized,
    edit?edit.normalized:"",edit?edit.plain:"",edit?edit.count:0].join("\t");
  }).join("\n")+
  (edits.size&&!rows.length?"\nDOGADAJI BEZ METAPODATAKA:\n"+[...edits.values()].map(e=>[e.id,e.normalized,e.plain,e.count].join("\t")).join("\n"):"");
}
copy.addEventListener("click",()=>{field.focus();field.select();});
section.append(head,note,counter,field,copy);host.append(section);
window.RAWNative.onOriginalVst3Parameter(p=>{
 if(!Number.isSafeInteger(p?.id)||typeof p.title!=="string")return;
 table.set(p.id,p);refresh();
});
window.RAWNative.onOriginalVst3Edit(edit=>{
 if(!Number.isSafeInteger(edit?.id)||!Number.isFinite(edit?.normalized)||!Number.isFinite(edit?.plain))return;
 const prev=edits.get(edit.id);edits.set(edit.id,{...edit,count:(prev?.count||0)+1});total++;refresh();
});
refresh();
})();