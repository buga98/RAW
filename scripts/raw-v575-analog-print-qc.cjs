/* RAW V5.75 — audio print acceptance only, NOT an ASIO audio interface recorder.
 * Compare user-supplied source & physically captured PCM WAV without making
 * fake analog processing claims. Supports PCM16/24/32 and float32 stereo WAV.
 */
"use strict";
const fs=require("node:fs");
const path=require("node:path");
const crypto=require("node:crypto");
const MAX_WAV_BYTES=256*1024*1024;
function inspectWav(buffer){
 if(!Buffer.isBuffer(buffer)||buffer.length<44||buffer.toString("ascii",0,4)!=="RIFF"||
   buffer.toString("ascii",8,12)!=="WAVE")throw Error("NOT_RIFF_WAV");
 let fmt=null,data=null,offset=12;
 while(offset+8<=buffer.length){
   const id=buffer.toString("ascii",offset,offset+4);
   const length=buffer.readUInt32LE(offset+4);
   const start=offset+8;
   if(start+length>buffer.length)throw Error("CORRUPT_WAVE_CHUNK");
   if(id==="fmt "&&length>=16){
     fmt={audioFormat:buffer.readUInt16LE(start),
       channels:buffer.readUInt16LE(start+2),
       sampleRate:buffer.readUInt32LE(start+4),
       byteRate:buffer.readUInt32LE(start+8),
       blockAlign:buffer.readUInt16LE(start+12),
       bitsPerSample:buffer.readUInt16LE(start+14)};
   }
   if(id==="data"&&!data)data={start,length};
   offset=start+length+(length%2);
 }
 if(!fmt||!data)throw Error("MISSING_WAVE_CHUNKS");
 if(fmt.channels!==2||fmt.sampleRate<8000||fmt.sampleRate>384000)throw Error("STEREO_PCM_REQUIRED");
 const {audioFormat,bitsPerSample,blockAlign}=fmt;
 if(!((audioFormat===1&&[16,24,32].includes(bitsPerSample))||
      (audioFormat===3&&bitsPerSample===32)))throw Error("UNSUPPORTED_PCM_WAVE_FORMAT");
 if(blockAlign!==fmt.channels*bitsPerSample/8||data.length%blockAlign!==0)
   throw Error("INVALID_PCM_ALIGNMENT");
 const frames=data.length/blockAlign;
 const step=bitsPerSample/8;
 if(frames===0)throw Error("EMPTY_WAV");
 let peak=0,sum=0,sumL=0,sumR=0,sumLR=0,clip=0,nonfinite=0;
 const read=(pos)=>{
   if(audioFormat===3)return buffer.readFloatLE(pos);
   if(bitsPerSample===16)return buffer.readInt16LE(pos)/32768;
   if(bitsPerSample===24){
     let v=buffer[pos]|(buffer[pos+1]<<8)|(buffer[pos+2]<<16);
     if(v&0x800000)v-=0x1000000;
     return v/8388608;
   }
   return buffer.readInt32LE(pos)/2147483648;
 };
 for(let i=0;i<frames;i++){
   const pos=data.start+i*blockAlign;
   const l=read(pos),r=read(pos+step);
   if(!Number.isFinite(l)||!Number.isFinite(r)){nonfinite++;continue;}
   peak=Math.max(peak,Math.abs(l),Math.abs(r));
   const fullScale=audioFormat===1?(1-Math.pow(2,1-bitsPerSample)):0.999999;
   if(Math.abs(l)>=fullScale||Math.abs(r)>=fullScale)clip++;
   sum+=l*l+r*r;sumL+=l*l;sumR+=r*r;sumLR+=l*r;
 }
 const rms=Math.sqrt(sum/(frames*2));
 const db=v=>v>0?Number((20*Math.log10(v)).toFixed(2)):null;
 return {
   sampleRate:fmt.sampleRate,channels:2,format:audioFormat===3?"FLOAT32":"PCM"+bitsPerSample,
   frames,durationSec:Number((frames/fmt.sampleRate).toFixed(3)),
   samplePeakDbfs:db(peak),unweightedRmsDbfs:db(rms),
   clippedFrames:clip,nonFiniteFrames:nonfinite,
   stereoCorrelation:sumL>0&&sumR>0?Number((sumLR/Math.sqrt(sumL*sumR)).toFixed(4)):null,
   audioHash:crypto.createHash("sha256").update(buffer.subarray(data.start,data.start+data.length)).digest("hex")
 };
}
function inspectFile(filename){
 const size=fs.statSync(filename).size;
 if(size>MAX_WAV_BYTES)throw Error("WAV_FILE_TOO_LARGE_FOR_PILOT");
 return inspectWav(fs.readFileSync(filename));
}
function compareAnalogPrint(source,capture){
 const issues=[];
 if(source.sampleRate!==capture.sampleRate)issues.push("SAMPLE_RATE_MISMATCH");
 if(source.channels!==capture.channels)issues.push("CHANNEL_COUNT_MISMATCH");
 if(capture.nonFiniteFrames>0)issues.push("NONFINITE_CAPTURE_SAMPLES");
 if(capture.clippedFrames>0)issues.push("CAPTURE_CLIPPING");
 if(capture.unweightedRmsDbfs===null||capture.unweightedRmsDbfs < -80)
   issues.push("SILENT_OR_NEAR_SILENT_CAPTURE");
 const similarDuration=Math.abs(source.durationSec-capture.durationSec)<=.5;
 if(!similarDuration)issues.push("CAPTURE_LENGTH_DIFFERS_MORE_THAN_0_5_SECONDS");
 if(source.audioHash===capture.audioHash)issues.push("AUDIO_PAYLOAD_IDENTICAL_VERIFY_ANALOG_BYPASS");
 return {
   kind:"RAW_ANALOG_PRINT_QC",
   verifiedPhysicalRoute:false,
   source,capture,
   errors:issues.filter(x=>["SAMPLE_RATE_MISMATCH","CHANNEL_COUNT_MISMATCH","NONFINITE_CAPTURE_SAMPLES","CAPTURE_CLIPPING","SILENT_OR_NEAR_SILENT_CAPTURE"].includes(x)),
   warnings:issues.filter(x=>!["SAMPLE_RATE_MISMATCH","CHANNEL_COUNT_MISMATCH","NONFINITE_CAPTURE_SAMPLES","CAPTURE_CLIPPING","SILENT_OR_NEAR_SILENT_CAPTURE"].includes(x)),
   note:"Measurements are file-based ONLY. This program cannot prove that the recording passed through physical analog hardware."
 };
}
if(require.main===module){
 const input=process.argv[2],output=process.argv[3];
 if(!input||!output){
   console.error("Usage: node scripts/raw-v575-analog-print-qc.cjs <source.wav> <captured-output.wav>");
   process.exitCode=2;
 }else{
   try{
     const result=compareAnalogPrint(inspectFile(path.resolve(input)),inspectFile(path.resolve(output)));
     console.log(JSON.stringify(result,null,2));
     if(result.errors.length)process.exitCode=1;
   }catch(error){console.error("RAW analog print QC:",error.message);process.exitCode=1;}
 }
}
module.exports={inspectWav,compareAnalogPrint,inspectFile};
