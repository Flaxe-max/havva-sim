$ErrorActionPreference="Stop"
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$nuget = Join-Path $env:USERPROFILE ".nuget\packages\microsoft.web.webview2\1.0.3537.50"
New-Item -ItemType Directory -Force "Windows\game" | Out-Null
Copy-Item "HavvaSimulator.html" "Windows\game\HavvaSimulator.html" -Force
foreach($part in @("Core","WinForms")){
 Copy-Item "$nuget\lib\net462\Microsoft.Web.WebView2.$part.dll" "Windows\" -Force
}
Copy-Item "$nuget\runtimes\win-x64\native\WebView2Loader.dll" "Windows\" -Force
foreach($part in @("LICENSE","NOTICE")){Copy-Item "$nuget\$part.txt" "Windows\WebView2-$part.txt" -Force}
Add-Type -AssemblyName System.Drawing
$b=New-Object System.Drawing.Bitmap 64,64
$g=[System.Drawing.Graphics]::FromImage($b)
$g.SmoothingMode="AntiAlias"
$g.Clear([System.Drawing.Color]::FromArgb(12,19,30))
$g.TranslateTransform(32,32)
$g.RotateTransform(10)
$fill=New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255,211,66))
$g.FillRectangle($fill,-18,-22,11,44)
$g.FillRectangle($fill,7,-22,11,44)
$g.FillRectangle($fill,-8,-5,16,10)
$icon=[System.Drawing.Icon]::FromHandle($b.GetHicon())
$file=[IO.File]::Create((Join-Path $PSScriptRoot "game.ico"))
$icon.Save($file)
$file.Close()
$icon.Dispose()
$fill.Dispose()
$g.Dispose()
$b.Dispose()
& "$env:windir\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:x64 /optimize+ /win32icon:desktop\game.ico /out:Windows\HavvaSimulator.exe /r:System.Windows.Forms.dll /r:System.Drawing.dll /r:Windows\Microsoft.Web.WebView2.WinForms.dll /r:Windows\Microsoft.Web.WebView2.Core.dll desktop\Host.cs
if ($LASTEXITCODE -ne 0) {throw "Compiler failed"}
