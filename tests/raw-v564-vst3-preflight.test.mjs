import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,writeFileSync,mkdirSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {inspectPluginFile,inspectBettermaker} from "../scripts/raw-v564-vst3-preflight.mjs";

test("V564 preflight does not execute or load Bettermaker plugin",()=>{
  const base=mkdtempSync(join(tmpdir(),"raw-v564-"));
  try{
    const good=join(base,"MasteringEqualizer.vst3");
    writeFileSync(good,Buffer.from([0x4d,0x5a,0x00,0x00]));
    const out=inspectPluginFile(good);
    assert.equal(out.exists,true);
    assert.equal(out.portableExecutableHeader,true);
    assert.equal(out.reason,"PE_HEADER_FOUND_NOT_HOST_VERIFIED");
  }finally{rmSync(base,{recursive:true,force:true})}
});

test("V564 preflight refuses empty and unexpected binaries",()=>{
  const base=mkdtempSync(join(tmpdir(),"raw-v564-"));
  try{
    const empty=join(base,"empty.vst3"),bad=join(base,"bad.vst3");
    writeFileSync(empty,"");writeFileSync(bad,"not a PE file");
    assert.equal(inspectPluginFile(empty).usable,false);
    assert.equal(inspectPluginFile(bad).reason,"UNEXPECTED_BINARY_HEADER");
    assert.equal(inspectPluginFile(join(base,"missing.vst3")).exists,false);
    mkdirSync(join(base,"bundle.vst3"));
    assert.equal(inspectPluginFile(join(base,"bundle.vst3")).reason,"VST3_BUNDLE_DIRECTORY_REQUIRES_NATIVE_INSPECTION");
  }finally{rmSync(base,{recursive:true,force:true})}
});

test("V564 preflight blocks non-Windows execution",()=>{
  const out=inspectBettermaker({platform:"darwin",inspector:()=>{throw Error("must not inspect") }});
  assert.equal(out.studioWindows,false);
  assert.equal(out.nativeHostImplemented,false);
  assert.equal(out.next,"WINDOWS_OR_VST3_INSTALLATION_REQUIRED");
});

test("V564 preflight never claims native host or hardware validation",()=>{
  const out=inspectBettermaker({platform:"win32",inspector:path=>({path,usable:true,exists:true})});
  assert.equal(out.vst3BinaryLocated,true);
  assert.equal(out.nativeHostImplemented,false);
  assert.equal(out.originalEditorVerifiedInRAW,false);
  assert.equal(out.physicalHardwareVerifiedByThisScript,false);
  assert.equal(out.next,"NATIVE_VST3_HOST_IMPLEMENTATION_REQUIRED");
});
