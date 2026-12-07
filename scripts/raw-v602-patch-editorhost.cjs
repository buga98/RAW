/* RAW V602: transfer the selected original VST3 controller explicitly into
 * Studio dispatch, with cross-thread publication via std::atomic.
 * The hosting process owns the underlying editor through plugProvider.
 * This only verifies VST3 controller state, never physical USB hardware.
 */
"use strict";
const fs=require("node:fs"),path=require("node:path");
const {patch:base}=require("./raw-v601-patch-editorhost.cjs");
function change(s,needle,replacement){
 if(!s.includes(needle))throw Error("V602_ANCHOR_NOT_FOUND "+needle.slice(0,100));
 return s.replace(needle,replacement);
}
function patch(input){
 let s=base(input);
 s=change(s,"#include <mutex>","#include <mutex>\n#include <atomic>");
 s=change(s,
 "static std::mutex rawV597Mutex;",
 "static std::atomic<IEditController*> rawV602ActiveController {nullptr};\nstatic std::mutex rawV597Mutex;");
 const start=s.indexOf("static void rawV597DrainOnUiThread()");
 const end=s.indexOf("static constexpr UINT rawV599DispatchMessage",start);
 if(start<0||end<=start)throw Error("V602_DRAIN_SCOPE_NOT_FOUND");
 let drain=s.slice(start,end);
 drain=change(drain,
 ' std::cout << "RAW_V601_CONTROLLER_CHECK "',
 ' IEditController* controller=rawV602ActiveController.load(std::memory_order_acquire);\n std::cout << "RAW_V602_BINDING " << (controller ? 1 : 0) << std::endl;\n std::cout << "RAW_V601_CONTROLLER_CHECK "');
 drain=drain.replace(/gRawV595Controller/g,"controller");
 s=s.slice(0,start)+drain+s.slice(end);
 s=change(s,
 "static void rawV597StartStudioInput()\n{",
 "static void rawV597StartStudioInput(IEditController* controller)\n{");
 s=change(s,
 ' if (!enabled || std::strcmp(enabled,"1")!=0) return;',
 ' if (!enabled || std::strcmp(enabled,"1")!=0) return;\n if (!controller) { std::cout << "RAW_V602_BIND_ERROR NULL_CONTROLLER" << std::endl; return; }\n rawV602ActiveController.store(controller,std::memory_order_release);\n std::cout << "RAW_V602_BOUND_CONTROLLER " << controller->getParameterCount() << " thread=" << GetCurrentThreadId() << std::endl;');
 s=change(s,
 "static void rawV597StartStudioInput() {}",
 "static void rawV597StartStudioInput(IEditController*) {}");
 s=change(s,
 "createViewAndShow (editController);\n rawV597StartStudioInput();",
 "createViewAndShow (editController);\n rawV597StartStudioInput(editController);");
 return s;
}
function apply(root){
 const file=path.join(root,"public.sdk","samples","vst-hosting","editorhost","source","editorhost.cpp");
 fs.writeFileSync(file,patch(fs.readFileSync(file,"utf8")),"utf8");
 console.log("RAW V602: explicitly bind native original controller to Studio dispatch");
}
if(require.main===module)apply(process.argv[2]);
module.exports={patch,apply};
