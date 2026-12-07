/* V596: enumerate every parameter exposed by the ORIGINAL vendor VST3 controller.
 * Names are diagnostics only; never treat them as authoritative hardware mapping.
 * Extends the already verified V595 SDK patch without modifying vendor binaries.
 */
"use strict";
const fs=require("node:fs"),path=require("node:path");
const {patch:patch595}=require("./raw-v595-patch-editorhost.cjs");
function patch(source){
 source=patch595(source);
 const anchor='          << editController->getParameterCount () << std::endl;';
 if(!source.includes(anchor))throw Error("V596_CONTROLLER_ANCHOR_MISSING");
 const enumeration=[
  'for (int rawIndex = 0; rawIndex < editController->getParameterCount (); ++rawIndex)',
  '{',
  '    Steinberg::Vst::ParameterInfo rawInfo {};',
  '    if (editController->getParameterInfo (rawIndex, rawInfo) != kResultOk) continue;',
  '    std::cout << "RAW_V596_PARAM " << rawInfo.id << " " << rawInfo.stepCount',
  '              << " " << rawInfo.flags << " " << rawInfo.defaultNormalizedValue << " ";',
  '    for (int rawChar = 0; rawChar < 128 && rawInfo.title[rawChar]; ++rawChar)',
  '    {',
  '        const auto rawCode = static_cast<unsigned int> (rawInfo.title[rawChar]);',
  "        std::cout << (rawCode >= 33 && rawCode <= 126 && rawCode != 37 ? static_cast<char> (rawCode) : '_');",
  '    }',
  '    std::cout << std::endl;',
  '}'
 ].join("\n");
 return source.replace(anchor,anchor+"\n"+enumeration);
}
function apply(root){
 const file=path.join(root,"public.sdk","samples","vst-hosting","editorhost","source","editorhost.cpp");
 fs.writeFileSync(file,patch(fs.readFileSync(file,"utf8")),"utf8");
 console.log("RAW V596: complete vendor VST3 controller parameter enumeration enabled");
}
if(require.main===module)apply(process.argv[2]);
module.exports={patch,apply};
