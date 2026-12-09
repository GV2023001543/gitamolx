$ErrorActionPreference = "Continue"
npm install > npm-install.log 2>&1
$exit1 = $LASTEXITCODE
npm run build > npm-build.log 2>&1
$exit2 = $LASTEXITCODE
npx tsc --noEmit > npm-tsc.log 2>&1
$exit3 = $LASTEXITCODE
Add-Content -Path build-done.txt -Value "install=$exit1 build=$exit2 tsc=$exit3"
