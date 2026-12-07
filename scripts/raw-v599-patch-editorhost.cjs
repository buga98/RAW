/* RAW V599: deliver remote VST3 parameter commands to the actual Win32 UI
 * message loop using a message-only HWND, not a thread timer callback.
 * Patch the open-source Steinberg SDK sample; never patch manufacturer binaries.
 */
"use strict";
const fs=require("node:fs"),path=require("node:path");
const {patch:base}=require("./raw-v598-patch-editorhost.cjs");
function once(s,needle,replacement){
 if(!s.includes(needle))throw Error("V599_EXPECTED_ANCHOR: "+needle.slice(0,80));
 return s.replace(needle,replacement);
}
function patch(input){
 let s=base(input);
 s=once(s,"static void CALLBACK rawV597Timer(HWND, UINT, UINT_PTR, DWORD)",
              "static void rawV597DrainOnUiThread()");
 s=once(s,"static void rawV597Reader()",
 [
 "static constexpr UINT rawV599DispatchMessage=WM_APP+0x159;",
 "static HWND rawV599DispatchWindow=nullptr;",
 "static LRESULT CALLBACK rawV599WindowProc(HWND hwnd,UINT msg,WPARAM wp,LPARAM lp)",
 "{",
 " if(msg==rawV599DispatchMessage)",
 " {",
 "  std::cout << \"RAW_V599_DISPATCH\" << std::endl;",
 "  rawV597DrainOnUiThread();",
 "  return 0;",
 " }",
 " return DefWindowProcW(hwnd,msg,wp,lp);",
 "}",
 "static void rawV597Reader()"
 ].join("\n"));
 s=once(s,
 "  std::lock_guard<std::mutex> lock(rawV597Mutex);\n  if(rawV597Queue.size()<256) rawV597Queue.push_back({seq,static_cast<unsigned int>(rawId),value});",
 [
 "  bool queued=false;",
 "  { std::lock_guard<std::mutex> lock(rawV597Mutex);",
 "    if(rawV597Queue.size()<256)",
 "    { rawV597Queue.push_back({seq,static_cast<unsigned int>(rawId),value}); queued=true; } }",
 "  if(!queued)",
 "  { std::cout << \"RAW_V597_REJECT \" << seq << \" \" << rawId << \" QUEUE_FULL\" << std::endl; continue; }",
 "  std::cout << \"RAW_V599_QUEUED \" << seq << \" \" << rawId << std::endl;",
 "  if(!PostMessageW(rawV599DispatchWindow,rawV599DispatchMessage,0,0))",
 "    std::cout << \"RAW_V599_ERROR POST_MESSAGE_FAILED \" << seq << std::endl;"
 ].join("\n"));
 s=once(s,
 ' if (!SetTimer(nullptr,0,15,rawV597Timer))\n { std::cout << "RAW_V597_STUDIO_ERROR TIMER_FAILED" << std::endl; return; }',
 [
 ' WNDCLASSW cls {};',
 ' cls.lpfnWndProc=rawV599WindowProc;',
 ' cls.hInstance=GetModuleHandleW(nullptr);',
 ' cls.lpszClassName=L"RAWV599StudioDispatch";',
 ' if(!RegisterClassW(&cls) && GetLastError()!=ERROR_CLASS_ALREADY_EXISTS)',
 ' { std::cout << "RAW_V597_STUDIO_ERROR REGISTER_WINDOW_FAILED" << std::endl; return; }',
 ' rawV599DispatchWindow=CreateWindowExW(0,cls.lpszClassName,L"",0,',
 '   0,0,0,0,HWND_MESSAGE,nullptr,cls.hInstance,nullptr);',
 ' if(!rawV599DispatchWindow)',
 ' { std::cout << "RAW_V597_STUDIO_ERROR CREATE_WINDOW_FAILED" << std::endl; return; }'
 ].join("\n"));
 s=once(s,
 ' std::cout << "RAW_V597_STUDIO_READY" << std::endl;',
 ' std::cout << "RAW_V599_UI_DISPATCH_READY" << std::endl;\n std::cout << "RAW_V597_STUDIO_READY" << std::endl;');
 return s;
}
function apply(root){
 const file=path.join(root,"public.sdk","samples","vst-hosting","editorhost","source","editorhost.cpp");
 fs.writeFileSync(file,patch(fs.readFileSync(file,"utf8")),"utf8");
 console.log("RAW V599: message-only Win32 HWND dispatches VST3 commands on GUI thread");
}
if(require.main===module)apply(process.argv[2]);
module.exports={patch,apply};
