/* RAW V601: expose native callback's controller guard and queue state.
 * This deliberately DOES NOT claim controller/hardware application.
 */
"use strict";
const fs=require("node:fs"),path=require("node:path");
const {patch:base}=require("./raw-v600-patch-editorhost.cjs");
function change(s,needle,replacement){
 if(!s.includes(needle))throw Error("V601_ANCHOR_NOT_FOUND "+needle.slice(0,100));
 return s.replace(needle,replacement);
}
function patch(input){
 let s=base(input);
 s=change(s,
 ' if (!gRawV595Controller) return;\n std::deque<RawV597Command> commands;\n { std::lock_guard<std::mutex> lock(rawV597Mutex); commands.swap(rawV597Queue); }',
 [
 ' std::cout << "RAW_V601_CONTROLLER_CHECK " << (gRawV595Controller ? 1 : 0) << " thread=" << GetCurrentThreadId() << std::endl;',
 ' if (!gRawV595Controller) { std::cout << "RAW_V601_CONTROLLER_NULL" << std::endl; return; }',
 ' std::deque<RawV597Command> commands;',
 ' std::cout << "RAW_V601_QUEUE_LOCK_BEGIN" << std::endl;',
 ' { std::lock_guard<std::mutex> lock(rawV597Mutex);',
 '   std::cout << "RAW_V601_QUEUE_SIZE " << rawV597Queue.size() << std::endl;',
 '   commands.swap(rawV597Queue); }',
 ' std::cout << "RAW_V601_QUEUE_LOCK_END " << commands.size() << std::endl;'
 ].join("\n"));
 s=change(s,
 '  std::cout << "RAW_V599_QUEUED " << seq << " " << rawId << std::endl;',
 '  std::cout << "RAW_V599_QUEUED " << seq << " " << rawId << " thread=" << GetCurrentThreadId() << std::endl;');
 return s;
}
function apply(root){
 const file=path.join(root,"public.sdk","samples","vst-hosting","editorhost","source","editorhost.cpp");
 fs.writeFileSync(file,patch(fs.readFileSync(file,"utf8")),"utf8");
 console.log("RAW V601: controller guard and queue dispatch diagnostics");
}
if(require.main===module)apply(process.argv[2]);
module.exports={patch,apply};
