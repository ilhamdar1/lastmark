$ErrorActionPreference = 'Stop'
$sdk = "$env:LOCALAPPDATA\Android\Sdk"
$bt = "$sdk\build-tools\36.0.0"
$aj = "$sdk\platforms\android-37.0\android.jar"
$proj = Split-Path $MyInvocation.MyCommand.Path
$app = Split-Path $proj
$b = "$proj\build"
$out = Join-Path $app "Lastmark.apk"
New-Item -ItemType Directory -Force -Path "$b\dex", "$proj\assets\www" | Out-Null
Copy-Item "$app\app\*" "$proj\assets\www\" -Recurse -Force
& "$bt\aapt2.exe" compile --dir "$proj\res" -o "$b\res.zip"
if ($LASTEXITCODE -ne 0) { throw "aapt2 compile failed" }
& "$bt\aapt2.exe" link -o "$b\base.apk" -I "$aj" --manifest "$proj\AndroidManifest.xml" "$b\res.zip" -A "$proj\assets" --java "$b\gen" --min-sdk-version 26 --target-sdk-version 34 --version-code 1 --version-name 1.0
if ($LASTEXITCODE -ne 0) { throw "aapt2 link failed" }
Remove-Item "$b\classes" -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force -Path "$b\classes" | Out-Null
$src = @(Get-ChildItem "$proj\java\app\lastmark\*.java" | ForEach-Object { $_.FullName }) + "$b\gen\app\lastmark\R.java"
& javac -source 8 -target 8 -nowarn -classpath "$aj" -d "$b\classes" @src
if ($LASTEXITCODE -ne 0) { throw "javac failed" }
jar --create --file "$b\classes.jar" -C "$b\classes" .
& "$bt\d8.bat" --lib "$aj" --min-api 26 --output "$b\dex" "$b\classes.jar"
if ($LASTEXITCODE -ne 0) { throw "d8 failed" }
# jar uf re-adds zip data descriptors that break AssetManager on device; repack cleanly with Python
python "$proj\repack.py" "$b\base.apk" "$b\unsigned.apk" "$b\dex\classes.dex"
if ($LASTEXITCODE -ne 0) { throw "repack failed" }
& "$bt\zipalign.exe" -f 4 "$b\unsigned.apk" "$b\aligned.apk"
if ($LASTEXITCODE -ne 0) { throw "zipalign failed" }
$ErrorActionPreference = 'Continue'
& "$bt\apksigner.bat" sign --ks "$proj\lastmark.keystore" --ks-pass pass:lastmark123 --key-pass pass:lastmark123 --out $out "$b\aligned.apk" 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) { throw "sign failed" }
Get-Item $out | Select-Object FullName, Length
