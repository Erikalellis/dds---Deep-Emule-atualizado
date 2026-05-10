# 📑 Manual Técnico Master - Deep Emule v3.3 (Cloud Ready)

Este documento detalha o ecossistema tecnológico do Deep Emule, integrando o motor de emulação, segurança e sistemas de entrada e nuvem.

## 🏗️ 1. Arquitetura Híbrida e Motores (Cores)
O app utiliza uma ponte de alta performance entre o JavaScript (React Native) e o código nativo (C++ via JNI):
- **Camada de Áudio**: Utiliza **Google Oboe** com buffer dinâmico. Cores leves operam com 3 bursts; cores pesados (PS1/N64) utilizam 4 bursts para eliminar estalos e garantir sincronia total.
- **Camada de Vídeo**: Renderização direta em `SurfaceView` via C++, com suporte a filtros de scanline e correção de cor integrados.

## 🛡️ 2. Segurança e Ativação Beta
O controle de acesso é rigoroso e vinculado ao hardware:
- **ID de Hardware**: Capturado via `react-native-device-info`.
- **Vínculo Firebase**: Cada um dos 50 códigos beta é "queimado" e associado ao ID do primeiro celular que o utiliza. 
- **Auto-Ativação**: O app re-valida o acesso localmente via `AsyncStorage` para permitir jogabilidade offline contínua.

## 💾 3. Persistence e Cloud Save
- **Auto-Save**: O sistema realiza um dump da RAM do console no **Slot 9** toda vez que o usuário sai do jogo.
- **Google Drive Sync**: Implementado via `lib/cloudSave.ts`. O Slot 9 é sincronizado automaticamente com a pasta oculta `appDataFolder` da conta Google do usuário.
- **Auto-Resume**: Ao reiniciar o mesmo jogo, o app restaura o estado do Slot 9 (local ou nuvem) instantaneamente.

## 🎮 4. Entrada e Mapeamento Bluetooth
Implementamos um listener nativo para controle total sobre periféricos:
- **Modo Captura**: O `BluetoothHIDManager` possui um estado de escuta de baixo nível que intercepta KeyCodes físicos.
- **Profiles**: Suporte nativo a DualShock 4/5, Xbox Series e Nintendo Switch (com inversão de botões automática).

## 🖼️ 5. Metadados e Capas Brasileiras
- **Refinamento BR**: Script `scripts/refinar_capas_br.py` focado em buscar capas de traduções e hacks brasileiras via APIs secundárias (Libretro/Screenscraper).

---
*Deep Darkness Studios - Erika Lellis*
