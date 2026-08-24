param(
    [ValidateSet('home', 'admin')]
    [string]$Page = 'home'
)

$runtimeNode = 'C:\Users\kosge\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe'
$node = Get-Command node -ErrorAction SilentlyContinue
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$targetPath = if ($Page -eq 'admin') { 'admin-login.html' } else { '' }
$targetUrl = "http://127.0.0.1:3000/$targetPath"
Set-Location -LiteralPath $projectRoot

$alreadyRunning = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
if ($alreadyRunning) {
    Start-Process $targetUrl
    exit 0
}

$browserLauncher = Start-Job -ArgumentList $targetUrl -ScriptBlock {
    param($url)
    Start-Sleep -Seconds 2
    Start-Process $url
}

if ($node) {
    & $node.Source backend/server.mjs
} elseif (Test-Path $runtimeNode) {
    & $runtimeNode backend/server.mjs
} else {
    Write-Host 'Node.js is required to start VE LORA. Install Node.js LTS, then run this file again.' -ForegroundColor Yellow
}
