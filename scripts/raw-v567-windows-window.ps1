# RAW V5.67 — capture ONLY the visible native EditorHost window or send pointer actions.
# Local studio pilot, invoked exclusively by the loopback Node service.
# Requires a real interactive Windows desktop session. No hidden desktop capture.
[CmdletBinding()]
param(
  [ValidateSet('frame','down','move','up')][string]$Action='frame',
  [ValidateRange(0,1)][double]$X=0.5,
  [ValidateRange(0,1)][double]$Y=0.5
)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class RawV567Win32 {
  [StructLayout(LayoutKind.Sequential)] public struct RECT {
    public int Left,Top,Right,Bottom;
  }
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x,int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint flags,uint dx,uint dy,uint data,UIntPtr extra);
}
'@
$window=Get-Process -Name 'editorhost' -ErrorAction SilentlyContinue |
 Where-Object { $_.MainWindowHandle -ne [IntPtr]::Zero -and [RawV567Win32]::IsWindowVisible($_.MainWindowHandle) } |
 Select-Object -First 1
if(-not $window){throw 'EDITORHOST_WINDOW_NOT_FOUND: open V566 Bettermaker on the Windows desktop first'}
$rect=New-Object RawV567Win32+RECT
if(-not [RawV567Win32]::GetWindowRect($window.MainWindowHandle,[ref]$rect)){
 throw 'GET_WINDOW_RECT_FAILED'
}
$width=$rect.Right-$rect.Left; $height=$rect.Bottom-$rect.Top
if($width -lt 200 -or $height -lt 150 -or $width -gt 3000 -or $height -gt 2200){
 throw 'INVALID_EDITOR_WINDOW_SIZE'
}
if($Action -eq 'frame'){
  $bitmap=New-Object System.Drawing.Bitmap($width,$height)
  try {
    $graphics=[System.Drawing.Graphics]::FromImage($bitmap)
    try{
      $graphics.CopyFromScreen($rect.Left,$rect.Top,0,0,(New-Object System.Drawing.Size($width,$height)))
    }finally{$graphics.Dispose()}
    $stream=New-Object System.IO.MemoryStream
    try {
      $bitmap.Save($stream,[System.Drawing.Imaging.ImageFormat]::Jpeg)
      @{width=$width;height=$height;image=[Convert]::ToBase64String($stream.ToArray());title='RAW - Remote Audio Workstation'} |
        ConvertTo-Json -Compress -Depth 2
    }finally{$stream.Dispose()}
  }finally{$bitmap.Dispose()}
  exit 0
}
$px=$rect.Left+[Math]::Min($width-1,[Math]::Max(0,[Math]::Floor($X*$width)))
$py=$rect.Top+[Math]::Min($height-1,[Math]::Max(0,[Math]::Floor($Y*$height)))
[void][RawV567Win32]::SetForegroundWindow($window.MainWindowHandle)
[void][RawV567Win32]::SetCursorPos($px,$py)
if($Action -eq 'down'){[RawV567Win32]::mouse_event(0x0002,0,0,0,[UIntPtr]::Zero)}
if($Action -eq 'up'){[RawV567Win32]::mouse_event(0x0004,0,0,0,[UIntPtr]::Zero)}
@{ok=$true;action=$Action} | ConvertTo-Json -Compress
