/* RAW V5.92 DATA-ONLY pilot. Local UI model != verified manufacturer VST3 mapping.
 * Static allowlist, no image/pointer/audio payloads accepted.
 */
"use strict";
const CONTROLS=Object.freeze({
  eq1Gain:Object.freeze({min:-15,max:15,step:0.1,unit:"dB"}),
  eq1Freq:Object.freeze({min:22,max:475,step:1,unit:"Hz"}),
  eq1Q:Object.freeze({min:0.2,max:7,step:0.1,unit:"Q"})
});
function validate(command){
 if(!command||typeof command!=="object"||Array.isArray(command)||
    Object.keys(command).sort().join(",")!=="deviceId,parameter,seq,value")return null;
 if(command.deviceId!=="bettermaker_eq"||!Object.hasOwn(CONTROLS,command.parameter))return null;
 const def=CONTROLS[command.parameter];
 if(typeof command.value!=="number"||!Number.isFinite(command.value)||
    command.value<def.min||command.value>def.max||
    !Number.isSafeInteger(command.seq)||command.seq<1||command.seq>Number.MAX_SAFE_INTEGER)return null;
 const snapped=def.min+Math.round((command.value-def.min)/def.step)*def.step;
 if(Math.abs(snapped-command.value)>0.00001)return null;
 return Object.freeze({deviceId:command.deviceId,parameter:command.parameter,value:Number(command.value.toFixed(5)),seq:command.seq});
}
module.exports={CONTROLS,validate};
