# DeepEmule Elite - Script de Backup de Resgate
# Para uso antes de formatar o PC

$Source = "C:\Users\robso\Downloads\deep-emule-metadata-v1"
$BackupDrive = Read-Host "Digite a letra do seu HD de Backup (Ex: D, E, F)"
$Destination = "$($BackupDrive):\bakDDS\DeepEmule_Project"

Write-Host "`n[1/3] Preparando ambiente para backup limpo..." -ForegroundColor Cyan

# Pastas para ignorar (muito grandes e recriáveis)
$Exclude = @(
    "node_modules",
    "android\.gradle",
    "android\app\build",
    "android\.cxx",
    "android\.idea",
    "\.artifacts",
    "build",
    "\.git"
)

if (!(Test-Path "$($BackupDrive):")) {
    Write-Host "ERRO: Disco $($BackupDrive): nao encontrado!" -ForegroundColor Red
    exit
}

if (!(Test-Path $Destination)) {
    New-Item -ItemType Directory -Path $Destination -Force
}

Write-Host "[2/3] Copiando arquivos críticos (Interface + NDK + Configs)..." -ForegroundColor Cyan

# Usando robocopy para máxima velocidade e segurança
$ExcludeParams = $Exclude | ForEach-Object { "/XD `"$Source\$_`"" }
$Command = "robocopy `"$Source`" `"$Destination`" /S /E /Z /ZB /R:5 /W:5 /TBD /NP /V /MT:32 " + ($ExcludeParams -join " ")

Invoke-Expression $Command

Write-Host "[3/3] Criando script de Auto-Instalacao para o PC novo..." -ForegroundColor Cyan

$RestoreScript = @"
@echo off
title RESTAURACAO DEEP EMULE ELITE
echo ===========================================
echo   RESTAURANDO DEPENDENCIAS DO PROJETO
echo ===========================================
echo.
echo 1. Verificando PNPM...
where pnpm >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [!] PNPM nao encontrado. Instalando via NPM...
    call npm install -g pnpm
)

echo.
echo 2. Instalando bibliotecas React Native...
call pnpm install

echo.
echo 3. Limpando Gradle antigo...
cd android && call gradlew clean && cd ..

echo.
echo ===========================================
echo   PROJETO PRONTO PARA USO NO NOVO PC!
echo ===========================================
pause
"@

$RestoreScript | Out-File -FilePath "$Destination\RESTAURAR_PROJETO.bat" -Encoding ASCII

Write-Host "`nSUCESSO! Backup concluido em: $Destination" -ForegroundColor Green
Write-Host "Quando formatar o PC, basta rodar o arquivo 'RESTAURAR_PROJETO.bat' dentro da pasta de backup." -ForegroundColor Yellow
pause
