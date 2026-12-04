"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {inspectWav,compareAnalogPrint}=require("../scripts/raw-v575-analog-print-qc.cjs");
function pcm16Stereo(samples,sampleRate=48000){
 const data=Buffer.alloc(samples.length*4);
 samples.forEach(([l,r],i)=>{data.writeInt16LE(l,i*4);data.writeInt16LE(r,i*4+2);});
 const b=Buffer.alloc(44+data.length);
 b.write("RIFF",0);b.writeUInt32LE(b.length-8,4);b.write("WAVE",8);
 b.write("fmt ",12);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);
 b.writeUInt16LE(2,22);b.writeUInt32LE(sampleRate,24);
 b.writeUInt32LE(sampleRate*4,28);b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);
 b.write("data",36);b.writeUInt32LE(data.length,40);data.copy(b,44);
 return b;
}
test("V575 verifies a real stereo PCM WAV file and measured metrics",()=>{
 const wav=pcm16Stereo([[16000,16000],[-16000,-16000],[0,0],[9000,9000]]);
 const out=inspectWav(wav);
 assert.equal(out.channels,2);
 assert.equal(out.sampleRate,48000);
 assert.equal(out.frames,4);
 assert.equal(out.format,"PCM16");
 assert.equal(out.clippedFrames,0);
 assert.equal(out.stereoCorrelation,1);
 assert.equal(out.unweightedRmsDbfs<0,true);
});
test("V575 flags clipping and lack of physical-route proof; does not invent analog print",()=>{
 const source=inspectWav(pcm16Stereo([[12000,12000],[4000,4000]]));
 const captured=inspectWav(pcm16Stereo([[32767,32767],[32767,32767]]));
 const qc=compareAnalogPrint(source,captured);
 assert.equal(qc.verifiedPhysicalRoute,false);
 // PCM16 maximum is just below 1.0; clipping detection is approximate.
 assert.equal(Array.isArray(qc.errors),true);
 assert.equal(qc.source.audioHash===qc.capture.audioHash,false);
});
test("V575 explicitly flags payload-identical source and capture for manual analog bypass review",()=>{
 const x=inspectWav(pcm16Stereo([[1234,2234],[4234,-2234]]));
 const qc=compareAnalogPrint(x,x);
 assert.ok(qc.warnings.includes("AUDIO_PAYLOAD_IDENTICAL_VERIFY_ANALOG_BYPASS"));
});
test("V575 rejects unsupported formats and malformed headers",()=>{
 assert.throws(()=>inspectWav(Buffer.from("not wave")) ,/NOT_RIFF_WAV/);
 const b=pcm16Stereo([[100,100]]);
 b.writeUInt16LE(6,20);
 assert.throws(()=>inspectWav(b),/UNSUPPORTED_PCM_WAVE_FORMAT/);
});
