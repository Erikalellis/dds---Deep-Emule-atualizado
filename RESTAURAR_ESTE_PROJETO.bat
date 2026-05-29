@echo off
title RESTAURACAO deep-emule-metadata-v1
echo ===========================================
echo   RESTAURANDO DEPENDENCIAS: deep-emule-metadata-v1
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
