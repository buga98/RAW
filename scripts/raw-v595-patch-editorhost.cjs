/* V595: patch *official SDK source* during Windows GitHub build, not vendor binary.
 * VST3 IComponentHandler::performEdit reports true native plugin UI edits.
 */
"use strict";
const fs=require("node:fs"),path=require("node:path");
function patch(source){
 const marker="class ComponentHandler : public IComponentHandler";
 if(!source.includes(marker))throw Error("SDK_COMPONENT_HANDLER_ANCHOR_MISSING");
 source=source.replace(marker, "static IEditController* gRawV595Controller = nullptr;\n\n"+marker);
 const handlerEnd=source.indexOf("static ComponentHandler gComponentHandler;");
 const handlerStart=source.indexOf(marker);
 if(handlerEnd<handlerStart)throw Error("SDK_HANDLER_BOUNDARIES_MISSING");
 const oldHandler=source.slice(handlerStart,handlerEnd);
 // Plugin must see successful edit callbacks; stock example returns kNotImplemented.
 const acceptingHandler=oldHandler.replace(/return kNotImplemented;/g,"return kResultOk;");
 source=source.slice(0,handlerStart)+acceptingHandler+source.slice(handlerEnd);
 const before='SMTG_DBPRT2 ("performEdit called (%d, %f)\\n", id, valueNormalized);';
 if(!source.includes(before))throw Error("SDK_PERFORM_EDIT_ANCHOR_MISSING");
 source=source.replace(before,before+[
  'if (valueNormalized >= 0. && valueNormalized <= 1.)',
  '{',
  '    const double plain = gRawV595Controller',
  '        ? gRawV595Controller->normalizedParamToPlain (id, valueNormalized)',
  '        : valueNormalized;',
  '    if (std::isfinite (plain))',
  '    {',
  '        std::cout << "RAW_V595_EDIT " << id << " "',
  '                  << valueNormalized << " " << plain << std::endl;',
  '    }',
  '}'
 ].join("\n"));
 const target='editController->release (); // plugProvider does an addRef';
 if(!source.includes(target))throw Error("SDK_CONTROLLER_ANCHOR_MISSING");
 source=source.replace(target,target+[
  'gRawV595Controller = editController;',
  'std::cout << "RAW_V595_CONTROLLER_READY "',
  '          << editController->getParameterCount () << std::endl;'
 ].join("\n"));
 if(!source.includes('#include <cmath>'))source=source.replace('#include <cstdio>','#include <cstdio>\n#include <cmath>');
 if(!source.includes('RAW_V595_EDIT'))throw Error("NO_PARAMETER_TAP");
 return source;
}
function apply(sdkRoot){
 if(typeof sdkRoot!=="string"||!sdkRoot)throw Error("SDK_ROOT_REQUIRED");
 const file=path.join(sdkRoot,"public.sdk","samples","vst-hosting","editorhost","source","editorhost.cpp");
 const source=fs.readFileSync(file,"utf8");
 fs.writeFileSync(file,patch(source),"utf8");
 console.log("RAW V595 official VST3 EditorHost callback capture enabled",file);
}
if(require.main===module)apply(process.argv[2]);
module.exports={patch,apply};
