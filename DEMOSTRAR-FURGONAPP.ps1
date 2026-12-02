# Abre el navegador de exposición contra un servidor existente; no reinicia FurgonApp.
param(
    [string]$Url = 'http://127.0.0.1:3000',
    [ValidateRange(1,120)][int]$PausaSegundos = 12,
    [switch]$Manual,
    [switch]$Verificar
)
$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Instala Node.js 20.9 o superior.' }
    if (-not (Test-Path -LiteralPath 'frontend/node_modules/@playwright/test')) {
        Write-Host 'Preparando las dependencias del navegador de demostración...'
        Push-Location (Join-Path $PSScriptRoot 'frontend')
        try { & npm.cmd ci; if ($LASTEXITCODE -ne 0) { throw 'No se pudieron instalar las dependencias.' } }
        finally { Pop-Location }
    }
    $demoArgs = @('frontend/demostracion/recorrido.mjs','--url',$Url,'--pausa',"$PausaSegundos")
    if ($Manual) { $demoArgs += '--manual' }
    if ($Verificar) { $demoArgs += '--verificar' }
    & node @demoArgs
    if ($LASTEXITCODE -ne 0) { Write-Host 'Hay funciones fallidas, bloqueadas o pendientes. Revisa el informe de la ejecución.' -ForegroundColor Yellow }
} finally { Pop-Location }
