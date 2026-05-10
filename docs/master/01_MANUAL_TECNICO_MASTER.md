# 📑 Manual Técnico Master - Deep Emule v3.2

Este documento detalha o ecossistema tecnológico do Deep Emule, integrando o motor de emulação, segurança e sistemas de entrada.

## 🏗️ 1. Arquitetura Híbrida e Motores (Cores)
O app utiliza uma ponte de alta performance entre o JavaScript (React Native) e o código nativo (C++ via JNI):
- **Camada de Áudio**: Utiliza **Google Oboe** com buffer dinâmico. Cores leves operam com 3 bursts; cores pesados (PS1/N64) utilizam 4 bursts para eliminar estalos e garantir sincronia total.
- **Camada de Vídeo**: Renderização direta em `SurfaceView` via C++, com suporte a filtros de scanline e correção de cor integrados.

## 🛡️ 2. Segurança e Ativação Beta
O controle de acesso é rigoroso e vinculado ao hardware:
- **ID de Hardware**: Capturado via `react-native-device-info`.
- **Vínculo Firebase**: Cada um dos 50 códigos beta é "queimado" e associado ao ID do primeiro celular que o utiliza. 
- **Auto-Ativação**: O app re-valida o acesso localmente via `AsyncStorage` para permitir jogabilidade offline contínua.

## Persistence (Saves)
- **Auto-Save**: O sistema realiza um dump da RAM do console no **Slot 9** toda vez que o usuário sai do jogo.
- **Auto-Resume**: Ao reiniciar o mesmo jogo, o app restaura o estado do Slot 9 instantaneamente antes do título inicial (Boot Screen).

## 🎮 4. Entrada e Mapeamento Bluetooth
Implementamos um listener nativo para controle total sobre periféricos:
- **Modo Captura**: O `BluetoothHIDManager` possui um estado de escuta de baixo nível que intercepta KeyCodes físicos.
- **Profiles**: Suporte nativo a DualShock 4/5, Xbox Series e Nintendo Switch (com inversão de botões automática).

---
*Deep Darkness Studios - Erika Lellis*
