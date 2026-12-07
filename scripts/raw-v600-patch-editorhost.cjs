/* RAW V600: diagnostic stages for the native original Bettermaker controller.
 * Distinguishes enumeration, setter, readback, vendor text and repaint.
 * Avoids synchronous RDW_UPDATENOW in the plugin UI callback.
 */
"use strict";
const fs=require("node:fs"),path=require("node:path");
const {patch:base}=require("./raw-v599-patch-editorhost.cjs");
function change(s,needle,replacement){
 if(!s.includes(needle))throw Error("V600_ANCHOR_NOT_FOUND "+needle.slice(0,100));
 return s.replace(needle,replacement);
}
function patch(input){
 let s=base(input);
 s=change(s,
 ' for (const auto& cmd : commands)\n {',
 ' for (const auto& cmd : commands)\n {\n  std::cout << "RAW_V600_ENTER " << cmd.seq << " " << cmd.id << std::endl;');
 s=change(s,
 '  if (!known)\n  { std::cout',
 '  std::cout << "RAW_V600_LOOKUP_DONE " << cmd.seq << " " << (known ? 1 : 0) << std::endl;\n  if (!known)\n  { std::cout');
 s=change(s,
 '  const tresult result=gRawV595Controller->setParamNormalized(cmd.id,cmd.normalized);',
 '  std::cout << "RAW_V600_SET_BEGIN " << cmd.seq << std::endl;\n  const tresult result=gRawV595Controller->setParamNormalized(cmd.id,cmd.normalized);\n  std::cout << "RAW_V600_SET_END " << cmd.seq << " " << static_cast<int>(result) << std::endl;');
 s=change(s,
 '  const double got=gRawV595Controller->getParamNormalized(cmd.id);',
 '  std::cout << "RAW_V600_READ_BEGIN " << cmd.seq << std::endl;\n  const double got=gRawV595Controller->getParamNormalized(cmd.id);\n  std::cout << "RAW_V600_READ_END " << cmd.seq << " " << got << std::endl;');
 s=change(s,
 '  const tresult displayResult=gRawV595Controller->getParamStringByValue(cmd.id,got,rawV598Display);',
 '  std::cout << "RAW_V600_DISPLAY_BEGIN " << cmd.seq << std::endl;\n  const tresult displayResult=gRawV595Controller->getParamStringByValue(cmd.id,got,rawV598Display);\n  std::cout << "RAW_V600_DISPLAY_END " << cmd.seq << std::endl;');
 s=change(s,
 '  EnumWindows([](HWND hwnd,LPARAM data)->BOOL{',
 '  std::cout << "RAW_V600_REDRAW_BEGIN " << cmd.seq << std::endl;\n  EnumWindows([](HWND hwnd,LPARAM data)->BOOL{');
 s=change(s,
 'RDW_INVALIDATE|RDW_ALLCHILDREN|RDW_UPDATENOW',
 'RDW_INVALIDATE|RDW_ALLCHILDREN');
 s=change(s,
 '  },static_cast<LPARAM>(rawV598Pid));',
 '  },static_cast<LPARAM>(rawV598Pid));\n  std::cout << "RAW_V600_REDRAW_END " << cmd.seq << std::endl;');
 return s;
}
function apply(root){
 const file=path.join(root,"public.sdk","samples","vst-hosting","editorhost","source","editorhost.cpp");
 fs.writeFileSync(file,patch(fs.readFileSync(file,"utf8")),"utf8");
 console.log("RAW V600: detailed VST3 UI-thread stage diagnostics");
}
if(require.main===module)apply(process.argv[2]);
module.exports={patch,apply};
