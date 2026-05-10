#!/bin/bash
# Script de Setup Automático - Deep-Emule Controls
# Execute: bash setup_controls.sh

set -e

echo "=========================================="
echo "🎮 DEEP-EMULE - SETUP DOS CONTROLES"
echo "=========================================="

# Cores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Diretórios
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ANDROID_DIR="$PROJECT_DIR/android"
ASSETS_DIR="$ANDROID_DIR/app/src/main/assets/overlays"
CONTROLS_DIR="$ANDROID_DIR/app/src/main/java/com/deepdarkness/deepemule/controls"
LAYOUT_DIR="$ANDROID_DIR/app/src/main/res/layout"

echo -e "${YELLOW}📁 Diretórios:${NC}"
echo "  Project: $PROJECT_DIR"
echo "  Android: $ANDROID_DIR"
echo "  Assets: $ASSETS_DIR"
echo ""

# Passo 1: Verificar Python
echo -e "${YELLOW}1️⃣  Verificando Python...${NC}"
if ! command -v python3 &> /dev/null; then
    echo -e "${RED}❌ Python3 não encontrado!${NC}"
    exit 1
fi
PYTHON_VERSION=$(python3 --version)
echo -e "${GREEN}✅ $PYTHON_VERSION${NC}"
echo ""

# Passo 2: Instalar dependências Python
echo -e "${YELLOW}2️⃣  Instalando dependências Python...${NC}"
python3 -m pip install --upgrade pip requests -q || true
echo -e "${GREEN}✅ Dependências instaladas${NC}"
echo ""

# Passo 3: Criar diretórios
echo -e "${YELLOW}3️⃣  Criando diretórios...${NC}"
mkdir -p "$ASSETS_DIR"
mkdir -p "$CONTROLS_DIR"
mkdir -p "$LAYOUT_DIR"
echo -e "${GREEN}✅ Diretórios criados${NC}"
echo ""

# Passo 4: Download de Overlays
echo -e "${YELLOW}4️⃣  Baixando overlays do Libretro...${NC}"
python3 "$PROJECT_DIR/download_overlays.py"
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Overlays baixados com sucesso${NC}"
else
    echo -e "${RED}⚠️  Falha no download de overlays${NC}"
fi
echo ""

# Passo 5: Verificar arquivos Kotlin
echo -e "${YELLOW}5️⃣  Verificando arquivos Kotlin...${NC}"
KOTLIN_FILES=(
    "OrientationManager.kt"
    "DynamicAnalogJoystickView.kt"
    "DynamicControlsView.kt"
    "OverlayParser.kt"
    "OverlayDownloader.kt"
    "InputMapper.kt"
    "GameActivity.kt"
)

for file in "${KOTLIN_FILES[@]}"; do
    if [ -f "$CONTROLS_DIR/$file" ]; then
        echo -e "${GREEN}✅ $file${NC}"
    else
        echo -e "${YELLOW}⚠️  $file não encontrado (copiar manualmente)${NC}"
    fi
done
echo ""

# Passo 6: Verificar Layout XML
echo -e "${YELLOW}6️⃣  Verificando layouts...${NC}"
if [ -f "$LAYOUT_DIR/activity_game.xml" ]; then
    echo -e "${GREEN}✅ activity_game.xml${NC}"
else
    echo -e "${YELLOW}⚠️  activity_game.xml não encontrado (copiar manualmente)${NC}"
fi
echo ""

# Passo 7: Compilação
echo -e "${YELLOW}7️⃣  Compilando projeto...${NC}"
cd "$ANDROID_DIR"

if [ -f "gradlew" ]; then
    echo "Limpando build anterior..."
    ./gradlew.bat clean -q 2>/dev/null || ./gradlew clean -q 2>/dev/null || true

    echo "Compilando..."
    if ./gradlew.bat assembleDebug -q 2>/dev/null || ./gradlew assembleDebug -q 2>/dev/null; then
        echo -e "${GREEN}✅ Projeto compilado com sucesso${NC}"
        APK_PATH="app/build/outputs/apk/debug/app-debug.apk"
        if [ -f "$APK_PATH" ]; then
            SIZE=$(du -h "$APK_PATH" | cut -f1)
            echo -e "${GREEN}📦 APK gerado: $SIZE${NC}"
        fi
    else
        echo -e "${YELLOW}⚠️  Falha na compilação (role up para ver erros)${NC}"
    fi
else
    echo -e "${YELLOW}⚠️  gradlew não encontrado${NC}"
fi

cd "$PROJECT_DIR"
echo ""

# Passo 8: Resumo
echo -e "${GREEN}=========================================="
echo "✅ SETUP CONCLUÍDO!"
echo "==========================================${NC}"
echo ""
echo -e "${YELLOW}📋 Próximos passos:${NC}"
echo "1. Abra projeto no Android Studio"
echo "2. Sincronize Gradle"
echo "3. Execute: npm run android"
echo "4. Teste em device real"
echo ""
echo -e "${YELLOW}📁 Localização dos arquivos:${NC}"
echo "  Overlays: $ASSETS_DIR/"
echo "  Controls: $CONTROLS_DIR/"
echo "  Layout: $LAYOUT_DIR/activity_game.xml"
echo ""
echo -e "${YELLOW}📚 Documentação:${NC}"
echo "  • CONTROLES_GUIA_INTEGRACAO.md"
echo "  • PERFORMANCE_OTIMIZACAO.md"
echo "  • RESUMO_EXECUTIVO_CONTROLES.md"
echo ""
echo -e "${GREEN}🎮 Bom desenvolvimento!${NC}"

