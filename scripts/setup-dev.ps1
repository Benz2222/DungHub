# One-time setup of local secrets: the database password in .env, the rest in .NET user-secrets.
# Safe to run again: existing values are kept unless you pass a new one.
param(
    [Parameter(Mandatory = $true)][string]$OwnerEmail,
    [string]$OwnerPassword,
    [string]$Dotnet = 'D:\DevTools\dotnet\dotnet.exe'
)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$api = Join-Path $root 'backend\src\DungHub.Api'
if (-not (Test-Path $Dotnet)) { $Dotnet = 'dotnet' }

function New-Secret([int]$bytes) {
    $buffer = New-Object byte[] $bytes
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($buffer)
    $rng.Dispose()
    return -join ($buffer | ForEach-Object { $_.ToString('x2') })
}

$envFile = Join-Path $root '.env'
if (-not (Test-Path $envFile)) {
    [System.IO.File]::WriteAllText($envFile, "DB_PASSWORD=$(New-Secret 16)`n")
}
$line = Get-Content $envFile | Where-Object { $_ -like 'DB_PASSWORD=*' } | Select-Object -First 1
$dbPassword = $line.Substring('DB_PASSWORD='.Length)

$existing = & $Dotnet user-secrets list --project $api
$hasPassword = [bool]($existing | Where-Object { $_ -like 'Owner:Password = *' })

& $Dotnet user-secrets set 'ConnectionStrings:Default' "Host=localhost;Port=5434;Database=dunghub;Username=dunghub;Password=$dbPassword" --project $api | Out-Null
& $Dotnet user-secrets set 'Owner:Email' $OwnerEmail --project $api | Out-Null
if ($OwnerPassword) {
    & $Dotnet user-secrets set 'Owner:Password' $OwnerPassword --project $api | Out-Null
}
elseif (-not $hasPassword) {
    & $Dotnet user-secrets set 'Owner:Password' (New-Secret 8) --project $api | Out-Null
}

Write-Output 'Done. To see the sign-in password:'
Write-Output "  & '$Dotnet' user-secrets list --project backend\src\DungHub.Api"
