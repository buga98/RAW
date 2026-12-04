"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const ps=fs.readFileSync(path.join(__dirname,"..","scripts","raw-v569-brand-editorhost.ps1"),"utf8");

test("V580 floating editor remembers separate layouts per device in local user profile",()=>{
  assert.match(ps,/LOCALAPPDATA/);
  assert.match(ps,/plugin-windows/);
  assert.match(ps,/\$DeviceId\+'\.json'/);
  assert.match(ps,/ConvertFrom-Json/);
  assert.match(ps,/Set-Content -LiteralPath \$temp/);
  assert.match(ps,/Move-Item -LiteralPath \$temp/);
});
test("V580 layout remains monitor-aware and leaves vendor sizing to the V581 device rule",()=>{
  assert.match(ps,/Screen\]::AllScreens/);
  assert.match(ps,/\$visible/);
  assert.match(ps,/if\(\$visible\)\{\$left=\$x;\$top=\$y\}/);
  assert.match(ps,/SWP_NOSIZE/);
  assert.doesNotMatch(ps,/\$clampedWidth|\$clampedHeight|SetWindowPos\([^\n]*\$width/);
});
test("V580 layout watcher belongs to original process and fails safely",()=>{
  assert.match(ps,/\$initialStart=\$p\.StartTime/);
  assert.match(ps,/\$current\.StartTime -ne \$initialStart/);
  assert.match(ps,/FindProcessEditor/);
  assert.match(ps,/Start-Sleep -Milliseconds 900/);
  assert.match(ps,/Layout persistence must never interrupt/);
});
