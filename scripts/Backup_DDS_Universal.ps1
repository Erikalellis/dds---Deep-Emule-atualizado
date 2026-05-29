# DDS Universal Backup - Preparação para Formatação
# Este script salva todos os seus projetos Android/React Native

param (
    [string]$DriveLetter
)

if ([string]::IsNullOrWhiteSpace($DriveLetter)) {
    $DriveLetter = Read-Host "Digite a letra do seu HD de Backup (Ex: D, E, F)"
}

$BackupDrive = $DriveLetter.Replace(":", "")
$RootDestination = "$($BackupDrive):\backup dds"

# Lista de caminhos para escanear projetos
$ProjectSources = @(
    "C:\Users\robso\Downloads\deep-emule-metadata-v1",
    "C:\Users\robso\AndroidStudioProjects\DeepMule",
    "C:\Users\robso\AndroidStudioProjects\DeepReguest"
)

# Pastas pesadas para ignorar
$Exclude = @(
    "node_modules",
    "android\.gradle",
    "android\app\build",
    "android\.cxx",
    "android\.idea",
    "\.artifacts",
    "build",
    "\.git",
    "bin",
    "obj"
)

if (!(Test-Path "$($BackupDrive):")) {
    Write-Host "ERRO: Disco $($BackupDrive): não encontrado!" -ForegroundColor Red
    exit
}

if (!(Test-Path $RootDestination)) {
    New-Item -ItemType Directory -Path $RootDestination -Force
}

Write-Host "`n[INICIANDO BACKUP UNIVERSAL DDS]" -ForegroundColor Cyan
Write-Host "Destino: $RootDestination`n" -ForegroundColor Yellow

foreach ($Source in $ProjectSources) {
    if (Test-Path $Source) {
        $ProjectName = Split-Path $Source -Leaf
        $Dest = Join-Path $RootDestination $ProjectName

        Write-Host ">>> Copiando Projeto: $ProjectName..." -ForegroundColor Green

        # Criar pasta de destino para o projeto
        if (!(Test-Path $Dest)) { New-Item -ItemType Directory -Path $Dest -Force }

        # Robocopy para agilidade e segurança (limita retentativas e espera)
        $ExcludeParams = $Exclude | ForEach-Object { "/XD `"$Source\$_`"" }
        $Command = "robocopy `"$Source`" `"$Dest`" /S /E /Z /ZB /R:1 /W:1 /TBD /NP /V /MT:32 " + ($ExcludeParams -join " ")

        Invoke-Expression $Command

        # Criar o Restaurador para cada projeto individual
        $RestoreScript = @"
@echo off
title RESTAURACAO $ProjectName
echo ===========================================
echo   RESTAURANDO DEPENDENCIAS: $ProjectName
echo ===========================================
echo.
echo 1. Verificando PNPM...
where pnpm >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [!] PNPM nao encontrado. Instalando via NPM...
    call npm install -g pnpm
)

echo.
echo 2. Instalando bibliotecas...
call pnpm install

echo.
echo 3. Limpando Gradle...
if exist android (
    cd android && call gradlew clean && cd ..
)

echo.
echo ===========================================
echo   PROJETO PRONTO!
echo ===========================================
pause
"@
        $RestoreScript | Out-File -FilePath "$Dest\RESTAURAR_ESTE_PROJETO.bat" -Encoding ASCII
    } else {
        Write-Host "[!] Aviso: Caminho não encontrado: $Source" -ForegroundColor Gray
    }
}

Write-Host "`n===============================================" -ForegroundColor Green
Write-Host "   BACKUP DE TODOS OS PROJETOS CONCLUIDO!" -ForegroundColor Green
Write-Host "   LOCAL: $RootDestination" -ForegroundColor Yellow
Write-Host "===============================================" -ForegroundColor Green
if ($null -eq $DriveLetter) { pause }
