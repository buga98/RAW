/* RAW V5.88 first-music-test: deterministic stereo WAV and quick comparison.
 * Offline local files only. Does NOT control a real VST3, interface, or USB device.
 * Usage:
 *   node scripts/raw-v588-audio-smoke.mjs generate
 *   node scripts/raw-v588-audio-smoke.mjs compare source.wav returned.wav
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
const fail=msg=>{throw new Error(msg)};
function generate(){
 const rate=48000,seconds=12,frames=rate*seconds;
 const pcm=Buffer.alloc(44+frames*4);
 pcm.write("RIFF",0);pcm.writeUInt32LE(pcm.length-8,4);
 pcm.write("WAVEfmt ",8);pcm.writeUInt32LE(16,16);pcm.writeUInt16LE(1,20);
 pcm.writeUInt16LE(2,22);pcm.writeUInt32LE(rate,24);pcm.writeUInt32LE(rate*4,28);
 pcm.writeUInt16LE(4,32);pcm.writeUInt16LE(16,34);
 pcm.write("data",36);pcm.writeUInt32LE(frames*4,40);
 for(let i=0;i<frames;i++){
  const t=i/rate,fade=Math.min(1,t/.1,(seconds-t)/.1);
  // Audio band checks: bass, mids and treble (3 sections) at safe -18dBFS.
  const hz=t<4?100:t<8?1000:6000;
  const v=Math.round(Math.sin(2*Math.PI*hz*t)*0.125*fade*32767);
  pcm.writeInt16LE(v,44+i*4);pcm.writeInt16LE(v,44+i*4+2);
 }
 const file=path.resolve("RAW_FIRST_AUDIO_TEST_48K_STEREO.wav");
 fs.writeFileSync(file,pcm);
 console.log("CREATED "+file+" (12 seconds, stereo 48 kHz, 16-bit PCM, ~ -18 dBFS)");
}
function readPcm(file){
 const bytes=fs.readFileSync(file);
 if(bytes.length<44||bytes.toString("ascii",0,4)!=="RIFF"||
   bytes.toString("ascii",8,12)!=="WAVE")fail("NOT_WAV");
 let p=12,fmt=null,data=null;
 while(p+8<=bytes.length){
  const id=bytes.toString("ascii",p,p+4),size=bytes.readUInt32LE(p+4);
  if(p+8+size>bytes.length)fail("INVALID_WAV_CHUNK");
  if(id==="fmt "){fmt={codec:bytes.readUInt16LE(p+8),channels:bytes.readUInt16LE(p+10),
   rate:bytes.readUInt32LE(p+12),bits:bytes.readUInt16LE(p+22)};}
  if(id==="data"){data=bytes.subarray(p+8,p+8+size);break;}
  p+=8+size+(size&1);
 }
 if(!fmt||!data||fmt.codec!==1||fmt.channels!==2||![16,24].includes(fmt.bits))
  fail("WAV_PCM_STEREO_16_OR_24_REQUIRED");
 const stride=fmt.bits/8;
 const frames=Math.floor(data.length/(stride*2));
 const sample=(i,ch)=>{const off=(i*2+ch)*stride;
  if(fmt.bits===16)return data.readInt16LE(off)/32768;
  return data.readIntLE(off,3)/8388608;
 };
 let sum=0,peak=0,clip=0;
 for(let i=0;i<frames;i++)for(let ch=0;ch<2;ch++){
  const v=sample(i,ch);sum+=v*v;peak=Math.max(peak,Math.abs(v));
  if(Math.abs(v)>=0.99997)clip++;
 }
 const db=v=>v>0?+(20*Math.log10(v)).toFixed(2):null;
 return {file:path.resolve(file),sha256:crypto.createHash("sha256").update(bytes).digest("hex"),
  rate:fmt.rate,bits:fmt.bits,frames,durationSec:+(frames/fmt.rate).toFixed(3),
  rmsDbfs:db(Math.sqrt(sum/(frames*2))),peakDbfs:db(peak),clippedSamples:clip};
}
const [mode,a,b]=process.argv.slice(2);
if(mode==="generate")generate();
else if(mode==="compare"){
 if(!a||!b)fail("USAGE_COMPARE_SOURCE_AND_CAPTURE");
 const original=readPcm(a),captured=readPcm(b);
 console.log(JSON.stringify({original,captured,
  sameSha256:original.sha256===captured.sha256,
  note:"Different file hashes/levels do NOT prove analog processing. Confirm physical routing and EQ change by bypass A/B and calibrated live capture."},null,2));
}else fail("USE generate OR compare");
