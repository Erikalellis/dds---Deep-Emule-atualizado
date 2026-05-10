# 📑 Manual Técnico Master - Deep Emule v3.1

Este documento é a autoridade máxima sobre o funcionamento técnico do Deep Emule, consolidando arquitetura, segurança e engenharia.

## 🏗️ 1. Arquitetura Híbrida (Core Engine)
O Deep Emule opera em três camadas distintas que se comunicam em tempo real:
1. **Frontend (React Native)**: Gerencia a UI (NativeWind), biblioteca de jogos, metadados e lógica de acesso.
2. **Bridge (C++ JNI)**: Localizada em `android/app/src/main/cpp/emulador_libretro_bridge.cpp`. Traduz eventos JS para o motor Libretro.
3. **Engine (Libretro Cores)**: Binários `.so` em `jniLibs` que executam o hardware original dos consoles.

## 🛡️ 2. Ecossistema de Segurança e Acesso (Beta)
Implementamos um sistema de proteção contra pirataria e controle de distribuição:
- **Firebase Realtime Database**: Centraliza os 50 códigos de acesso exclusivos.
- **Trava de Hardware (Device ID)**: Utiliza `react-native-device-info` para capturar o ID único do aparelho. No primeiro uso, o código beta é vinculado permanentemente ao hardware.
- **Validação Offline**: Uma vez validado via nuvem, o acesso é persistido no `AsyncStorage` para permitir jogabilidade sem internet.

## 🔄 3. Ciclo de Vida e Persistência (Auto-Save)
O Deep Emule v3.1 introduz a **Fluidez Total**:
- **Auto-Save**: Ao fechar o emulador ou o app, o estado atual é salvo automaticamente no **Slot 9**.
- **Auto-Resume**: Ao reiniciar o jogo, o app verifica o Slot 9 e restaura a partida instantaneamente.

## 🎮 4. Subsistema de Entrada (Input)
- **Virtual Gamepads**: Overlays em PNG carregados nativamente.
- **Bluetooth HID**: Módulo preparado para detectar Joysticks externos (Xbox/PS4).
- **Mapeamento**: Tela de configuração pronta para registrar botões físicos.

---
*Deep Darkness Studios - Erika Lellis*
