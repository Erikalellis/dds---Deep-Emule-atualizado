# 🎮 Deep-Emule

Emulador multi-sistema para Android construído com **React Native 0.76.9 (Bare CLI)** + Libretro.  
Interface cyberpunk neon, navegação por abas, biblioteca de ROMs com metadados, e integração nativa C/C++ via NDK.

---

## 📋 Índice

- [Pré-requisitos](#pré-requisitos)
- [Instalação](#instalação)
- [Configuração de Fontes (Vector Icons)](#configuração-de-fontes-vector-icons)
- [Executando o projeto](#executando-o-projeto)
- [Build Android](#build-android)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Dependências principais](#dependências-principais)
- [Arquitetura](#arquitetura)
- [Limitações conhecidas](#limitações-conhecidas)
- [Solução de problemas](#solução-de-problemas)

---

## Pré-requisitos

Certifique-se de ter instalado **exatamente** as versões abaixo.

| Ferramenta | Versão mínima | Observações |
|---|---|---|
| Node.js | `>=20 <22` | Recomendado: 20 LTS |
| pnpm | `>=9` | `npm install -g pnpm` |
| JDK | 17 | OpenJDK ou Zulu JDK 17 |
| Android Studio | Ladybug \| 2024.2+ | SDK Manager incluído |
| Android SDK | API 35 (compileSdk) | Instalar via SDK Manager |
| Android NDK | `26.1.10909125` | Instalar via SDK Manager |
| CMake | 3.22+ | Instalar via SDK Manager |
| ANDROID_HOME | configurado | Variável de ambiente obrigatória |

### Variáveis de ambiente (Windows PowerShell)

```powershell
# Adicione ao seu perfil do PowerShell ($PROFILE) ou às variáveis do sistema
$env:ANDROID_HOME = "C:\Users\<seu-usuario>\AppData\Local\Android\Sdk"
$env:Path += ";$env:ANDROID_HOME\platform-tools"
$env:Path += ";$env:ANDROID_HOME\emulator"
```

> **Verificação rápida:**
> ```powershell
> adb version         # deve imprimir a versão
> java -version       # deve mostrar versão 17.x
> node -v             # deve mostrar v20.x
> ```

---

## Instalação

```powershell
# 1. Clone ou extraia o projeto
cd C:\caminho\para\deep-emule-metadata-v1

# 2. Instale as dependências JavaScript
pnpm install

# 3. Vincule as fontes dos ícones (vector icons)
npx react-native-asset
```

---

## Configuração de Fontes (Vector Icons)

O projeto usa `react-native-vector-icons` com o conjunto **MaterialIcons**.  
Em projetos bare RN CLI, as fontes `.ttf` precisam estar em  
`android/app/src/main/assets/fonts/`.

### Opção A — automática (recomendada)

```powershell
# Após o pnpm install, execute:
npx react-native-asset
```

O comando lê o `react-native.config.js` (já configurado com o caminho das fontes)  
e copia automaticamente todos os arquivos `.ttf` para o diretório correto.

### Opção B — manual

```powershell
# Crie o diretório de fontes (caso não exista)
New-Item -ItemType Directory -Force -Path "android\app\src\main\assets\fonts"

# Copie apenas a fonte usada pelo projeto
Copy-Item "node_modules\react-native-vector-icons\Fonts\MaterialIcons.ttf" `
          "android\app\src\main\assets\fonts\"
```

### Verificação

```powershell
Get-ChildItem "android\app\src\main\assets\fonts"
# Deve listar: MaterialIcons.ttf
```

> **Por que é necessário?**  
> O React Native CLI não copia fontes automaticamente em projetos bare.  
> Sem o arquivo `.ttf` em `assets/fonts/`, os ícones da barra de navegação  
> (`home`, `library-books`, `settings`) aparecerão como quadrados vazios.

---

## Executando o projeto

### 1. Inicie o Metro Bundler

```powershell
pnpm start
# ou
pnpm start -- --reset-cache   # limpa o cache do bundler
```

### 2. Conecte um dispositivo Android

```powershell
# Liste dispositivos conectados
adb devices
# Exemplo de saída esperada:
# List of devices attached
# CB512EYJSP    device
```

> O dispositivo precisa estar com **Depuração USB** habilitada  
> (Configurações → Opções do desenvolvedor → Depuração USB).

### 3. Execute no Android

```powershell
# Em outro terminal (com o Metro já rodando):
pnpm android
# ou diretamente:
npx react-native run-android
```

O app será compilado, instalado e aberto automaticamente no dispositivo.

---

## Build Android

### APK Debug

```powershell
cd android
.\gradlew.bat assembleDebug
```

O APK gerado estará em:
```
android\app\build\outputs\apk\debug\app-debug.apk
```

### APK Release

> ⚠️ Para produção, gere sua própria keystore. Veja:  
> https://reactnative.dev/docs/signed-apk-android

```powershell
cd android
.\gradlew.bat assembleRelease
```

O APK gerado estará em:
```
android\app\build\outputs\apk\release\app-release.apk
```

### Verificação de TypeScript

```powershell
# Volta para a raiz do projeto
cd ..
pnpm check
```

---

## Estrutura do projeto

```
deep-emule/
├── App.tsx                          # Raiz: navegação + providers
├── index.js                         # Entry point: registra 'main'
├── global.css                       # CSS global para NativeWind
├── babel.config.js                  # Babel: @react-native/babel-preset + NativeWind
├── metro.config.js                  # Metro: NativeWind + defaults
├── tailwind.config.js               # Tailwind: tokens de cor cyberpunk
├── theme.config.js                  # Paleta de cores centralizada
├── react-native.config.js           # Config CLI: packageName + font assets
├── tsconfig.json                    # TypeScript: paths @/ → ./
├── nativewind-env.d.ts              # Tipos gerados pelo NativeWind
├── react-native-vector-icons.d.ts   # Tipos para MaterialIcons
│
├── app/                             # Telas da aplicação
│   ├── (tabs)/
│   │   ├── index.tsx                # Tela Início
│   │   ├── biblioteca.tsx           # Biblioteca de ROMs
│   │   └── configuracoes.tsx        # Configurações
│   ├── detalhes-jogo.tsx            # Detalhes de um jogo
│   └── emulador.tsx                 # Tela de emulação
│
├── components/                      # Componentes reutilizáveis
│   ├── haptic-tab.tsx               # Botão de aba com feedback háptico
│   ├── screen-container.tsx         # Container SafeArea
│   ├── styled.tsx                   # Wrappers NativeWind
│   └── ui/
│       └── icon-symbol.tsx          # Wrapper do MaterialIcons
│
├── hooks/
│   ├── use-colors.ts                # Hook: cores do tema ativo
│   └── use-color-scheme.ts          # Hook: dark/light mode
│
├── lib/
│   ├── contexto-emulacao.tsx        # Context API: estado global de emulação
│   ├── libretro-emulador.ts         # Gerenciador: ciclo de vida do jogo
│   ├── file-system.ts               # Wrappers para react-native-fs
│   └── utils.ts                     # Utilitários gerais
│
├── services/
│   ├── metadataService.ts           # Integração TheGamesDB API
│   ├── cacheService.ts              # Cache local via AsyncStorage
│   ├── metadataOrchestrator.ts      # Decisão cache vs. API
│   └── romScanner.ts                # Scanner de ROMs no filesystem Android
│
├── utils/
│   └── stringUtils.ts               # Normalização de nomes de ROMs
│
├── assets/
│   └── images/                      # Ícones do app (launcher, splash)
│
├── Icon Pack/                       # Ícones de sistemas (PNG 256×256)
│   └── *.png                        # NES, SNES, PS1, GBA, N64, ...
│
└── android/                         # Projeto Android nativo
    ├── build.gradle                 # Build raiz
    ├── gradle.properties            # NDK, SDK, New Arch, Hermes
    ├── settings.gradle
    └── app/
        ├── build.gradle             # Entry file, CMake, signing
        ├── proguard-rules.pro
        └── src/main/
            ├── AndroidManifest.xml
            ├── cpp/
            │   └── CMakeLists.txt   # Build do módulo nativo Libretro
            ├── jniLibs/             # .so pré-compiladas de núcleos Libretro
            └── java/com/deepdarkness/deepemule/
                ├── MainActivity.kt
                ├── MainApplication.kt
                ├── EmulationActivity.kt
                ├── EmuladorLibretroModule.kt
                ├── EmuladorLibretroNative.kt
                ├── EmuladorLibretroPackage.kt
                └── StorageAccessModule.kt
```

---

## Dependências principais

| Pacote | Versão | Função |
|---|---|---|
| `react-native` | `0.76.9` | Framework base |
| `@react-navigation/native` | `^7.0.14` | Navegação |
| `@react-navigation/bottom-tabs` | `^7.2.0` | Barra de abas |
| `@react-navigation/native-stack` | `^7.2.0` | Stack de navegação |
| `nativewind` | `^4.2.1` | Tailwind CSS para RN |
| `react-native-reanimated` | `~3.16.1` | Animações nativas |
| `react-native-gesture-handler` | `~2.20.2` | Gestos nativos |
| `react-native-screens` | `~4.4.0` | Otimização de telas |
| `react-native-safe-area-context` | `4.12.0` | Insets de área segura |
| `react-native-vector-icons` | `^10.2.0` | Ícones (MaterialIcons) |
| `react-native-fs` | `^2.20.0` | Acesso ao filesystem |
| `@react-native-async-storage/async-storage` | `^1.23.1` | Persistência de dados |
| `jszip` | `^3.10.1` | Descompressão de ROMs zip |

---

## Arquitetura

```
┌─────────────────────────────────────────┐
│      Interface de Usuário (React)        │
│   (Telas, Controles, Barra de Abas)     │
└────────────────────┬────────────────────┘
                     │
┌────────────────────▼────────────────────┐
│   Contexto de Emulação (TypeScript)     │
│   (Estado global via Context API)       │
└────────────────────┬────────────────────┘
                     │
┌────────────────────▼────────────────────┐
│  Gerenciador Libretro (TypeScript)      │
│  (Ciclo de vida, saves, FPS)            │
└────────────────────┬────────────────────┘
                     │ NativeModule bridge
┌────────────────────▼────────────────────┐
│   Módulo Nativo (Kotlin + C/C++ NDK)    │
│   (EmuladorLibretroModule + CMake)      │
└─────────────────────────────────────────┘
```

### Fluxo de dados: iniciar jogo

```
Usuário toca "Jogar"
  → tela Emulador abre
  → useEmulacao().iniciarJogo(romPath, coreId)
  → GerenciadorEmulador.iniciarJogo()
  → EmulationActivity (Kotlin)
  → BluetoothHIDMapper centraliza inputs (HW + Touch)
  → código nativo C++ (Libretro Bridge)
  → núcleo carrega ROM e calibra áudio (Oboe)
  → loop de emulação → frames na tela via SurfaceView
```

### Configurações de build Android

| Propriedade | Valor |
|---|---|
| `minSdkVersion` | 24 (Android 7.0) |
| `compileSdkVersion` | 35 |
| `targetSdkVersion` | 34 |
| `ndkVersion` | `26.1.10909125` |
| `newArchEnabled` | `true` (Nova Arquitetura) |
| `hermesEnabled` | `true` |
| ABI | `arm64-v8a` (release), `armeabi-v7a,arm64-v8a` (debug/dev) |

---

## Limitações conhecidas

| Limitação | Status |
|---|---|
| Mapeamento Bluetooth | ✅ Implementado via BluetoothHIDMapper |
| Suporte iOS | ❌ Não configurado (somente Android) |
| Libretro Bridge | ✅ Estável com suporte a Save States e Áudio Dinâmico |
| Windows MAX_PATH | ⚠️ Ninja build falha se o caminho for > 260 chars (Use `subst`) |

---

## Solução de problemas

### Ícones aparecem como quadrados (`□`)

As fontes do `react-native-vector-icons` não foram copiadas.

```powershell
npx react-native-asset
# Reinicie o Metro e reinstale o app:
pnpm start -- --reset-cache
pnpm android
```

### Erro `ANDROID_HOME is not set`

```powershell
$env:ANDROID_HOME = "C:\Users\<seu-usuario>\AppData\Local\Android\Sdk"
```

### Erro de CMake / NDK não encontrado

Abra o **Android Studio → SDK Manager → SDK Tools** e instale:
- NDK (Side by side) versão `26.1.10909125`
- CMake `3.22+`

### Metro reiniciar sem cache

```powershell
pnpm start -- --reset-cache
```

### Erro de Path Length no Windows (MAX_PATH)

Se o build falhar com erro no `mkdir` do Ninja (comum com `react-native-reanimated`), use o comando `subst`:

```powershell
# Mapeia a pasta do projeto para o drive Z:
subst Z: "C:\Caminho\Muito\Longo\Para\deep-emule-metadata-v1"
cd Z:
cd android
.\gradlew assembleDebug
```

### Erro "Unable to download JS bundle" (Connection refused)

Este erro ocorre quando o aplicativo no Android não consegue se comunicar com o servidor Metro.

**Soluções:**
1. **Metro Bundler:** Certifique-se de que o Metro está rodando (`pnpm start`).
2. **Redirecionamento ADB (USB):** Execute o comando para mapear a porta:
   ```powershell
   adb reverse tcp:8081 tcp:8081
   ```
3. **Dispositivo Físico (Wi-Fi):**
   - Sacuda o aparelho -> **Settings** -> **Debug server host & port for device**.
   - Digite o IP do seu PC e a porta 8081 (ex: `192.168.1.15:8081`).
4. **Permissões:** Verifique se o `AndroidManifest.xml` possui `android:usesCleartextTraffic="true"` (já configurado por padrão neste projeto).

### Limpar build Android completamente

```powershell
cd android
.\gradlew.bat clean
cd ..
pnpm android
```

### Verificar dispositivo conectado

```powershell
adb devices
# Se aparecer "unauthorized", aceite a solicitação no dispositivo
adb kill-server ; adb start-server ; adb devices
```

## 📑 Documentação Master (Nova)

Para detalhes profundos sobre como o sistema funciona e guias avançados de automação, consulte o novo:
👉 **[Índice Mestre de Documentação](docs/master/INDICE_MESTRE.md)**

---

## 📋 Documentação Detalhada

| Arquivo | Conteúdo |
|---|---|
| `arquitetura.md` | Diagrama de camadas, núcleos Libretro, callbacks, controles |
| `INTEGRACAO_LIBRETRO.md` | Guia completo de integração de núcleos Libretro |
| `METADATA_SYSTEM.md` | Sistema de metadados (TheGamesDB API + cache) |

---

*Deep-Emule v1.0.0 · Deep Darkness Studios · React Native 0.76.9 Bare CLI*

