$runtimeNode = 'C:\Users\kosge\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe'
$node = Get-Command node -ErrorAction SilentlyContinue
$browserLauncher = Start-Job -ScriptBlock {
    Start-Sleep -Seconds 2
    Start-Process 'http://127.0.0.1:3000/login.html'
}
if ($node) {
    & $node.Source backend/server.mjs
} elseif (Test-Path $runtimeNode) {
    & $runtimeNode backend/server.mjs
} else {
    Write-Host 'Node.js is required to start VE LORA. Install Node.js LTS, then run this file again.' -ForegroundColor Yellow
}
