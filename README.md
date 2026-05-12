# 🎮 DeepEmule (v3.0.0-PREMIUM)

Emulador multi-sistema de alta performance para Android construído com **React Native 0.76.9** + **Libretro Bridge (C++)**.  
Interface Cyberpunk Neon, suporte a Shaders CRT, Áudio de baixa latência (Oboe) e ativação via hardware.

---

## 🚀 Novidades da Versão 3.0.0

- **Kotlin 2.0.21:** Migração completa para o compilador Kotlin moderno com suporte a Compose nativo.
- **Firebase integration:** Crashlytics e Analytics integrados para estabilidade em produção.
- **NDK r27:** Otimizado para as APIs mais recentes do Android (35).
- **Build Ultra-Lean:** Restrito a `arm64-v8a` para reduzir o tamanho do APK e uso de memória.
- **Performance:** Estável em 60 FPS com integração de áudio dinâmico via Google Oboe.

---

## 📋 Pré-requisitos

Certifique-se de ter instalado **exatamente** as versões abaixo.

| Ferramenta | Versão mínima | Observações |
|---|---|---|
| Node.js | `v20 LTS` | Recomendado para estabilidade do Metro |
| pnpm | `>=9` | Gerenciador de pacotes ultra-rápido |
| JDK | 17 | Necessário para compatibilidade com Gradle 8.10 |
| Android SDK | API 35 | compileSdk 35 / targetSdk 34 |
| Android NDK | `27.0.12077973` | Instalado via SDK Manager |
| CMake | 3.22.1 | Necessário para build do módulo nativo |

---

## 🛠️ Configuração e Instalação

```powershell
# 1. Clone o projeto e entre na pasta
cd deep-emule-metadata-v1

# 2. Mapeie o drive virtual (CRÍTICO para evitar erros de MAX_PATH no Windows)
subst S: .
S:

# 3. Instale as dependências
pnpm install

# 4. Vincule os assets (fontes e ícones)
npx react-native-asset
```

---

## 🏗️ Guia de Build

### APK de Produção (Release)
O build de release gera um APK otimizado e assinado para performance máxima.

```powershell
cd android
.\gradlew assembleRelease --no-daemon
```
O APK gerado estará em: `android\app\build\outputs\apk\release\DeepEmule.apk`

### APK de Desenvolvimento (Debug)
```powershell
.\gradlew assembleDebug --no-daemon
```

---

## 📱 Implantação no Dispositivo

```powershell
# Instalação direta via ADB
adb install -r S:\android\app\build\outputs\apk\release\DeepEmule.apk

# Monitoramento de logs (Performance e Shaders)
adb logcat -s LibretroBridge:V
```

---

## 📂 Estrutura do Projeto (Clean Workspace)

- `app/`: Telas em React Native (Expo Router style).
- `components/`: UI Atômica e Controles Virtuais.
- `lib/`: Ponte TypeScript para o motor Libretro.
- `android/src/main/cpp/`: Motor nativo DeepEmule (Libretro Bridge).
- `legacy/`: Histórico de documentação e logs de versões anteriores.

---

## 🔐 Ativação

O app requer um código de ativação na primeira execução. Consulte o arquivo `beta_codes.txt` para chaves válidas para a versão 2026.

---

*© 2026 Deep Darkness Studios · Powered by React Native & Libretro*
