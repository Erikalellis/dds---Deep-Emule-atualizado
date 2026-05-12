@echo off
REM Script de Setup Automático - Deep-Emule Controls (Windows)
REM Execute: setup_controls.bat

setlocal enabledelayedexpansion

color 0A
echo.
echo ==========================================
echo 🎮 DEEP-EMULE - SETUP DOS CONTROLES
echo ==========================================
echo.

REM Diretórios
set PROJECT_DIR=%cd%
set ANDROID_DIR=%PROJECT_DIR%\android
set ASSETS_DIR=%ANDROID_DIR%\app\src\main\assets\overlays
set CONTROLS_DIR=%ANDROID_DIR%\app\src\main\java\com\deepdarkness\deepemule\controls
set LAYOUT_DIR=%ANDROID_DIR%\app\src\main\res\layout

echo 📁 Diretórios:
echo   Project: %PROJECT_DIR%
echo   Android: %ANDROID_DIR%
echo   Assets: %ASSETS_DIR%
echo.

REM PASSO 1: Verificar Python
echo ________________________________
echo 1️⃣  Verificando Python...
python --version >nul 2>&1
if !errorlevel! neq 0 (
    color 0C
    echo ❌ Python3 não encontrado!
    echo    Instale de: https://www.python.org/downloads/
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('python --version') do set PYTHON_VERSION=%%i
color 0A
echo ✅ %PYTHON_VERSION%
echo.

REM PASSO 2: Instalar dependências Python
echo ________________________________
echo 2️⃣  Instalando dependências Python...
python -m pip install --upgrade pip requests -q >nul 2>&1
if !errorlevel! equ 0 (
    color 0A
    echo ✅ Dependências instaladas
) else (
    color 0C
    echo ⚠️  Falha ao instalar dependências
)
echo.

REM PASSO 3: Criar diretórios
echo ________________________________
echo 3️⃣  Criando diretórios...
if not exist "%ASSETS_DIR%" mkdir "%ASSETS_DIR%"
if not exist "%CONTROLS_DIR%" mkdir "%CONTROLS_DIR%"
if not exist "%LAYOUT_DIR%" mkdir "%LAYOUT_DIR%"
color 0A
echo ✅ Diretórios criados
echo.

REM PASSO 4: Download de Overlays
echo ________________________________
echo 4️⃣  Baixando overlays do Libretro...
python "%PROJECT_DIR%\download_overlays.py"
if !errorlevel! equ 0 (
    color 0A
    echo ✅ Overlays baixados com sucesso
) else (
    color 0C
    echo ⚠️  Falha no download de overlays
)
echo.

REM PASSO 5: Verificar arquivos Kotlin
echo ________________________________
echo 5️⃣  Verificando arquivos Kotlin...
set "KOTLIN_FILES[0]=OrientationManager.kt"
set "KOTLIN_FILES[1]=DynamicAnalogJoystickView.kt"
set "KOTLIN_FILES[2]=DynamicControlsView.kt"
set "KOTLIN_FILES[3]=OverlayParser.kt"
set "KOTLIN_FILES[4]=OverlayDownloader.kt"
set "KOTLIN_FILES[5]=InputMapper.kt"
set "KOTLIN_FILES[6]=GameActivity.kt"

for /l %%i in (0,1,6) do (
    if exist "%CONTROLS_DIR%\!KOTLIN_FILES[%%i]!" (
        color 0A
        echo ✅ !KOTLIN_FILES[%%i]!
    ) else (
        color 0E
        echo ⚠️  !KOTLIN_FILES[%%i]! não encontrado
    )
)
echo.

REM PASSO 6: Verificar Layout XML
echo ________________________________
echo 6️⃣  Verificando layouts...
if exist "%LAYOUT_DIR%\activity_game.xml" (
    color 0A
    echo ✅ activity_game.xml
) else (
    color 0E
    echo ⚠️  activity_game.xml não encontrado
)
echo.

REM PASSO 7: Compilação
echo ________________________________
echo 7️⃣  Compilando projeto...
cd /d "%ANDROID_DIR%"

if exist "gradlew.bat" (
    echo Limpando build anterior...
    call gradlew.bat clean -q >nul 2>&1

    echo Compilando...
    call gradlew.bat assembleDebug -q

    if !errorlevel! equ 0 (
        color 0A
        echo ✅ Projeto compilado com sucesso

        if exist "app\build\outputs\apk\debug\app-debug.apk" (
            for %%I in (app\build\outputs\apk\debug\app-debug.apk) do set SIZE=%%~zI
            set /a SIZE_MB=!SIZE!/1048576
            echo 📦 APK gerado: !SIZE_MB! MB
        )
    ) else (
        color 0C
        echo ⚠️  Falha na compilação
    )
) else (
    color 0E
    echo ⚠️  gradlew.bat não encontrado
)

cd /d "%PROJECT_DIR%"
echo.

REM PASSO 8: Resumo
color 0A
echo ==========================================
echo ✅ SETUP CONCLUÍDO!
echo ==========================================
echo.

color 0E
echo 📋 Próximos passos:
echo 1. Abra projeto no Android Studio
echo 2. Sincronize Gradle
echo 3. Execute: npm run android
echo 4. Teste em device real
echo.

color 0A
echo 📁 Localização dos arquivos:
echo   Overlays: %ASSETS_DIR%\
echo   Controls: %CONTROLS_DIR%\
echo   Layout: %LAYOUT_DIR%\activity_game.xml
echo.

echo 📚 Documentação:
echo   • CONTROLES_GUIA_INTEGRACAO.md
echo   • PERFORMANCE_OTIMIZACAO.md
echo   • RESUMO_EXECUTIVO_CONTROLES.md
echo.

echo 🎮 Bom desenvolvimento!
echo.
pause

endlocal

