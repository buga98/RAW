/* RAW V598 Studio plug-in view synchronization diagnostic.
 * Works on our Steinberg SDK-based EditorHost; never patches manufacturer binaries.
 * Reports the vendor's exact displayed text and requests a redraw of the same
 * process's native UI windows after applying the controller value.
 * A redraw is NOT equivalent to USB hardware confirmation.
 */
"use strict";
const fs=require("node:fs"),path=require("node:path");
const {patch:base}=require("./raw-v597-patch-editorhost.cjs");
function patch(input){
 let s=base(input);
 const anchor='  const double got=gRawV595Controller->getParamNormalized(cmd.id);';
 if(!s.includes(anchor))throw Error("V598_EXPECTED_CONTROLLER_READBACK");
 const extra=[
 '  // The actual original controller reports its own formatted parameter string.',
 '  String128 rawV598Display {};',
 '  const tresult displayResult=gRawV595Controller->getParamStringByValue(cmd.id,got,rawV598Display);',
 '  std::string rawV598Ascii;',
 '  if (displayResult==kResultOk || displayResult==kResultTrue)',
 '  { for (int c=0;c<127 && rawV598Display[c];++c)',
 '    { const unsigned int u=static_cast<unsigned int>(rawV598Display[c]);',
 '      rawV598Ascii.push_back(u>=33 && u<=126 && u!=37 ? static_cast<char>(u) : \'_\'); } }',
 '  if (rawV598Ascii.empty()) rawV598Ascii="UNKNOWN";',
 '  std::cout << "RAW_V598_DISPLAY " << cmd.seq << " " << cmd.id << " " << rawV598Ascii << std::endl;',
 '  // Repaint native vendor editor after setter; a repaint does not modify manufacturer internals.',
 '  const DWORD rawV598Pid=GetCurrentProcessId();',
 '  EnumWindows([](HWND hwnd,LPARAM data)->BOOL{',
 '    DWORD pid=0;GetWindowThreadProcessId(hwnd,&pid);',
 '    if(pid==static_cast<DWORD>(data))',
 '       RedrawWindow(hwnd,nullptr,nullptr,RDW_INVALIDATE|RDW_ALLCHILDREN|RDW_UPDATENOW);',
 '    return TRUE;',
 '  },static_cast<LPARAM>(rawV598Pid));'
 ].join("\n");
 return s.replace(anchor,anchor+"\n"+extra);
}
function apply(root){
 const file=path.join(root,"public.sdk","samples","vst-hosting","editorhost","source","editorhost.cpp");
 fs.writeFileSync(file,patch(fs.readFileSync(file,"utf8")),"utf8");
 console.log("RAW V598: native controller value, manufacturer display string, window repaint");
}
if(require.main===module)apply(process.argv[2]);
module.exports={patch,apply};
