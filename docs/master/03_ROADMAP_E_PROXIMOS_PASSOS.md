# 🗺️ Roadmap de Evolução - Versão 3.2 (Final Alpha)

O estado atual do projeto e o caminho para a versão 1.0 de produção.

## ✅ 1. Concluído (Pronto para Teste Real)
- **Emulação Estável**: 8 consoles com áudio calibrado (Zero estalos).
- **Mapeamento Bluetooth**: Interface funcional para configurar controles externos.
- **Segurança v2**: Bloqueio de hardware vinculado ao Firebase.
- **Ciclo de Persistência**: Auto-Save/Resume (Slot 9) operacional.
- **Build Automatizado**: APK gerado com bundle JS embutido.

## 🚧 2. Em Desenvolvimento (Prioridade Imediata)
- **Cloud Save (Google Drive)**: Permitir que o Slot 9 seja sincronizado na conta Google do usuário.
- **Refinamento de Capas**: Script para buscar imagens brasileiras (Traduções/Hacks) via APIs secundárias.

## 🚀 3. Visão de Futuro (Versão 1.0 Production)
1. **Sistema de Shaders Nativo**: Filtros CRT pesados e distorção de tubo processados diretamente em C++.
2. **Multiplayer (Netplay)**: Emular o cabo link via Wi-Fi Direct para GameBoy e SNES.
3. **Galeria de Conquistas**: Integrar conquistas RetroAchievements via API nativa.

## 🐞 4. Riscos Monitorados
- **Android 15**: Testar novas regras de vibração (Haptics) e gerenciamento de energia que podem suspender o loop de emulação.
- **Thermal Throttling**: Otimizar o loop de N64 para evitar superaquecimento em sessões longas (+2 horas).
