$ErrorActionPreference = 'Stop'
$databasePath = Join-Path $PSScriptRoot 'data\velora.json'

try {
    $database = Get-Content -LiteralPath $databasePath -Raw | ConvertFrom-Json
    $administrators = @($database.users | Where-Object { $_.role -eq 'admin' })
    if ($administrators.Count -eq 0) { throw 'No administrator account exists in this VE LORA folder.' }
    if ($administrators.Count -gt 1) { throw 'More than one administrator exists. Reset must be completed from the Control Center.' }

    $administrator = $administrators[0]
    Write-Host ''
    Write-Host 'VE LORA ADMIN PASSWORD RESET' -ForegroundColor Magenta
    Write-Host "Account: $($administrator.email)" -ForegroundColor Cyan
    Write-Host 'Use at least 10 characters, one number, and one symbol.'
    Write-Host ''

    $firstSecure = Read-Host 'New password' -AsSecureString
    $secondSecure = Read-Host 'Confirm new password' -AsSecureString
    $firstPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($firstSecure)
    $secondPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secondSecure)
    try {
        $first = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($firstPointer)
        $second = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($secondPointer)
        if ($first -ne $second) { throw 'The passwords do not match.' }
        if ($first.Length -lt 10 -or $first -notmatch '[0-9]' -or $first -notmatch '[^A-Za-z0-9]') { throw 'Password must be at least 10 characters and include a number and symbol.' }

        $saltBytes = New-Object byte[] 16
        $random = [Security.Cryptography.RandomNumberGenerator]::Create()
        try { $random.GetBytes($saltBytes) }
        finally { $random.Dispose() }
        $salt = ([BitConverter]::ToString($saltBytes) -replace '-', '').ToLowerInvariant()
        $sha = [Security.Cryptography.SHA512]::Create()
        try { $digest = $sha.ComputeHash([Text.Encoding]::UTF8.GetBytes("${salt}:$first")) }
        finally { $sha.Dispose() }
        $digestHex = ([BitConverter]::ToString($digest) -replace '-', '').ToLowerInvariant()
        $administrator.passwordHash = "${salt}:$digestHex"
        $json = $database | ConvertTo-Json -Depth 30
        [IO.File]::WriteAllText($databasePath, $json, (New-Object Text.UTF8Encoding($false)))
        Write-Host ''
        Write-Host 'Password updated successfully. You can now start VE LORA Admin and log in.' -ForegroundColor Green
    }
    finally {
        if ($firstPointer -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($firstPointer) }
        if ($secondPointer -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($secondPointer) }
        $first = $null
        $second = $null
    }
}
catch {
    Write-Host ''
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}
