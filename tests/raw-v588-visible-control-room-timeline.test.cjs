"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const os=require("node:os");
const {spawnSync}=require("node:child_process");
const repo=path.join(__dirname,"..");
const read=p=>fs.readFileSync(path.join(repo,p),"utf8");

test("V588 timeline is a first-class sibling to the hidden native rack",()=>{
 const index=read("index.html"),css=read("raw-v588-visible-timeline.css");
 assert.match(index,/<div id="pluginHost"><\/div>\s*<div id="rawV588TimelineHost"/);
 assert.match(index,/function ensureNativeStudioTimeline\(\)/);
 assert.match(index,/if\(screenId==="plugin"\)ensureNativeStudioTimeline\(\)/);
 assert.match(index,/if\(TEST_MODE\)ensureNativeStudioTimeline\(\)/);
 assert.match(css,/#rawV588TimelineHost #rawAudioDock/);
 assert.match(css,/position:relative!important/);
 assert.match(index,/raw-v588-visible-timeline\.css/);
});
test("V588 local source chooser binds existing WaveSurfer player and region exporter",()=>{
 const index=read("index.html");
 assert.match(index,/id="rawV588SourceInput"/);
 assert.match(index,/id="waveTimeline"/);
 assert.match(index,/id="waveform"/);
 assert.match(index,/id="playheadTime"/);
 assert.match(index,/id="rawLocalExportBits"/);
 assert.match(index,/onclick="downloadLocalSourceRegionWav\(\)"/);
 assert.match(index,/initWaveform\(file\)/);
 assert.match(index,/window\.rawV588PlayPause=async function/);
 assert.match(index,/if\(!TEST_MODE\)return/);
 assert.match(read("raw-v587-studio-workflow.js"),/contains\("minimized"\)/);
});
test("V588 audio smoke WAV can be generated and measured offline without hardware",()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"raw-v588-audio-"));
 try{
  const script=path.join(repo,"scripts","raw-v588-audio-smoke.mjs");
  const a=spawnSync(process.execPath,[script,"generate"],{cwd:tmp,encoding:"utf8"});
  assert.equal(a.status,0,a.stderr);
  const target=path.join(tmp,"RAW_FIRST_AUDIO_TEST_48K_STEREO.wav");
  assert.ok(fs.statSync(target).size>500000);
  const b=spawnSync(process.execPath,[script,"compare",target,target],{cwd:tmp,encoding:"utf8"});
  assert.equal(b.status,0,b.stderr);
  const obj=JSON.parse(b.stdout);
  assert.equal(obj.sameSha256,true);
  assert.equal(obj.original.rate,48000);
  assert.equal(obj.original.bits,16);
  assert.equal(obj.original.durationSec,12);
  assert.equal(obj.original.clippedSamples,0);
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
});
