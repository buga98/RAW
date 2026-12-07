/* V597: optional original-VST3 Studio parameter writer added to official SDK EditorHost.
 * UI-thread parameter dispatch via Win32 message-loop timer; stdin is consumed
 * ONLY on a separate thread. Never modifies proprietary vendor binaries.
 * Readback confirms controller state, NOT Bettermaker USB hardware.
 */
"use strict";
const fs=require("node:fs"),path=require("node:path");
const {patch:base}=require("./raw-v596-patch-editorhost.cjs");
function patch(input){
 let s=base(input);
 const include="#include <iostream>";
 if(!s.includes(include))throw Error("V597_CPP_INCLUDE_ANCHOR");
 s=s.replace(include,include+"\n"+[
 '#include <iomanip>',
 '#include <deque>','#include <mutex>','#include <thread>',
 '#include <sstream>','#include <cstdlib>','#include <cstring>',
 '#if defined(_WIN32)','#include <windows.h>','#endif'
 ].join("\n"));
 // Keep full normalized precision across native stdout; do not quantize to 6 digits.
 s=s.replace('std::cout << "RAW_V595_EDIT "', 'std::cout << std::fixed << std::setprecision(15) << "RAW_V595_EDIT "');
 const head="static IEditController* gRawV595Controller = nullptr;";
 if(!s.includes(head))throw Error("V597_CPP_CONTROLLER_ANCHOR");
 const code=[
 '#if defined(_WIN32)',
 'struct RawV597Command { unsigned long long seq; unsigned int id; double normalized; };',
 'static std::mutex rawV597Mutex;',
 'static std::deque<RawV597Command> rawV597Queue;',
 'static void CALLBACK rawV597Timer(HWND, UINT, UINT_PTR, DWORD)',
 '{',
 ' if (!gRawV595Controller) return;',
 ' std::deque<RawV597Command> commands;',
 ' { std::lock_guard<std::mutex> lock(rawV597Mutex); commands.swap(rawV597Queue); }',
 ' for (const auto& cmd : commands)',
 ' {',
 '  bool known=false;',
 '  for (int i=0; i<gRawV595Controller->getParameterCount(); ++i)',
 '  {',
 '   ParameterInfo info {};',
 '   if (gRawV595Controller->getParameterInfo(i,info)==kResultOk && info.id==cmd.id)',
 '   { known=true; break; }',
 '  }',
 '  if (!known)',
 '  { std::cout << "RAW_V597_REJECT " << cmd.seq << " " << cmd.id << " UNKNOWN_ID" << std::endl; continue; }',
 '  const tresult result=gRawV595Controller->setParamNormalized(cmd.id,cmd.normalized);',
 '  const double got=gRawV595Controller->getParamNormalized(cmd.id);',
 '  if (!std::isfinite(got) || got<0. || got>1.)',
 '  { std::cout << "RAW_V597_REJECT " << cmd.seq << " " << cmd.id << " INVALID_READBACK" << std::endl; continue; }',
 '  std::cout << "RAW_V597_APPLIED " << cmd.seq << " " << cmd.id << " " << got << " " << (result==kResultOk ? 1 : 0) << std::endl;',
 ' }',
 '}',
 'static void rawV597Reader()',
 '{',
 ' std::string line;',
 ' while(std::getline(std::cin,line))',
 ' {',
 '  if (line.size()>128) continue;',
 '  std::istringstream in(line);',
 '  std::string tag,extra;',
 '  unsigned long long seq=0; unsigned long long rawId=0; double value=-1;',
 '  if (!(in>>tag>>seq>>rawId>>value) || (in>>extra) || tag!="RAW_V597_SET" ||',
 '      seq==0 || rawId>4294967295ULL || !std::isfinite(value) || value<0. || value>1.) continue;',
 '  std::lock_guard<std::mutex> lock(rawV597Mutex);',
 '  if(rawV597Queue.size()<256) rawV597Queue.push_back({seq,static_cast<unsigned int>(rawId),value});',
 ' }',
 '}',
 'static void rawV597StartStudioInput()',
 '{',
 ' const char* enabled=std::getenv("RAW_V597_STUDIO_PIPE");',
 ' if (!enabled || std::strcmp(enabled,"1")!=0) return;',
 ' if (!SetTimer(nullptr,0,15,rawV597Timer))',
 ' { std::cout << "RAW_V597_STUDIO_ERROR TIMER_FAILED" << std::endl; return; }',
 ' std::thread(rawV597Reader).detach();',
 ' std::cout << "RAW_V597_STUDIO_READY" << std::endl;',
 '}',
 '#else',
 'static void rawV597StartStudioInput() {}',
 '#endif'
 ].join("\n");
 s=s.replace(head,head+"\n"+code);
 const anchor="createViewAndShow (editController);";
 if(!s.includes(anchor))throw Error("V597_CPP_VIEW_ANCHOR");
 s=s.replace(anchor,anchor+"\n rawV597StartStudioInput();");
 return s;
}
function apply(root){
 const file=path.join(root,"public.sdk","samples","vst-hosting","editorhost","source","editorhost.cpp");
 fs.writeFileSync(file,patch(fs.readFileSync(file,"utf8")),"utf8");
 console.log("RAW V597 Studio native parameter input enabled (readback is NOT physical USB verification)");
}
if(require.main===module)apply(process.argv[2]);
module.exports={patch,apply};
