# 🚀 RELEASE NOTES - DEEP EMULE V1.0.0

A Deep Darkness Studios tem o prazer de anunciar a versão **1.0.0 "Cyber Stability"** do Deep Emule. Esta versão foca em estabilidade, performance nativa e uma experiência de usuário fluida.

## 🌟 DESTAQUES

### 🔗 Unified Libretro Bridge (C++)
- Implementação robusta de JNI para comunicação ultra-rápida.
- Suporte a áudio dinâmico via **Oboe** (Google) com calibração automática de latência.
- Gerenciamento de memória otimizado para evitar crashes durante trocas de núcleos.

### 🎮 Bluetooth & Touch Fusion
- **BluetoothHIDMapper**: Um mapeador centralizado que trata Gamepads Bluetooth e Controles Virtuais da mesma forma.
- Suporte a controles Xbox, PlayStation e genéricos.
- Joystick flutuante estilo "CoD Mobile" para maior conforto.

### 📂 Offline-First Metadata
- Sistema de metadados local que não depende de internet para mostrar capas e informações.
- Scanner de ROMs super veloz com normalização de nomes inteligente.

### 🎨 Cyberpunk UI
- Interface 100% Neon baseada em React Native + Tailwind (NativeWind).
- Splash Screen animada e transições suaves entre telas.

---

## 🔧 CORREÇÕES TÉCNICAS
- Resolvido problema de compilação Kotlin/Compose (Compatibilidade 1.5.15).
- Fixado erro de caminhos longos no Windows via documentação de workaround (`subst`).
- Estabilização de SurfaceView para evitar flicker na renderização nativa.

---

## 📦 COMO INSTALAR
1. Certifique-se de que o dispositivo Android está conectado.
2. Siga as instruções no [README.md](README.md).
3. Use o comando `npm run android` para instalar e rodar.

---
**Deep Emule - The Ultimate Neon Emulation Experience.**
*Desenvolvido por Deep Darkness Studios - 2026*
