# 🏗️ Arquitetura do Sistema - Deep Emule

O Deep Emule é um emulador híbrido que combina a flexibilidade do **React Native** com a performance bruta do **Libretro (C++)**.

## 1. Camadas do Aplicativo

### A. Interface de Usuário (React Native)
- **Tecnologia**: TypeScript, NativeWind (Tailwind), React Navigation.
- **Responsabilidade**: Gestão da biblioteca de ROMs, Busca de metadados (capas), Configurações e Menu de Pausa.
- **Arquivos**: `app/(tabs)/`, `components/`.

### B. Ponte Nativa (JNI / NDK)
- **Tecnologia**: C++, JNI (Java Native Interface).
- **Responsabilidade**: Traduzir os comandos do JavaScript para o motor Libretro e gerenciar o loop de frames em tempo real.
- **Arquivos**: `android/app/src/main/cpp/emulador_libretro_bridge.cpp`.

### C. Motores de Emulação (Cores)
- **Tecnologia**: Núcleos Libretro (.so).
- **Responsabilidade**: Executar o código das ROMs originais (NES, SNES, etc).
- **Localização**: `android/app/src/main/jniLibs/`.

## 2. Fluxo de Execução de Jogo
1. O usuário seleciona um jogo na **Biblioteca**.
2. O **GerenciadorEmulador** (JS) identifica a extensão e o núcleo necessário.
3. O Módulo Nativo é chamado via **EmuladorLibretroNative.kt**.
4. O motor C++ carrega o binário do núcleo e a ROM.
5. O áudio é processado via **Oboe** (baixa latência) e o vídeo é renderizado em um **SurfaceView**.

## 3. Gestão de Assets
- **ROMs**: Armazenadas em `Documents/roms` ou embutidas via `preload-roms`.
- **Gamepads**: Overlays em PNG/JSON carregados dinamicamente para sobrepor a tela de jogo.
- **Cache**: Capas e metadados persistidos via `AsyncStorage` e sistema de arquivos local.
