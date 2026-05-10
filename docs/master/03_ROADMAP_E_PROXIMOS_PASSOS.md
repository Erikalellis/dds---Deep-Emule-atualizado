# 🗺️ Roadmap de Evolução - Versão 3.3 (Final Alpha)

O estado atual do projeto e o caminho para a versão 1.0 de produção.

## ✅ 1. Concluído (Pronto para Teste Real)
- **Emulação Estável**: 8 consoles com áudio calibrado (Zero estalos).
- **Mapeamento Bluetooth**: Interface funcional para configurar controles externos.
- **Segurança v2**: Bloqueio de hardware vinculado ao Firebase.
- **Ciclo de Persistência**: Auto-Save/Resume (Slot 9) operacional.
- **Cloud Save (Google Drive)**: Infraestrutura de sincronização de saves pronta.
- **Refinamento de Capas**: Script para buscar imagens brasileiras (Traduções/Hacks) implementado.

## 🚧 2. Em Desenvolvimento (Prioridade Imediata)
- **Otimização do FPS em N64/PS1**: Ajustar os plugins de vídeo (GLES3) para rodar a 60 FPS cravados em celulares intermediários.
- **Finalização da UI de Mapeamento**: Salvar os perfis de controles físicos de forma permanente por dispositivo.

## 🚀 3. Visão de Futuro (Versão 1.0 Production)
1. **Sistema de Shaders Nativo**: Filtros CRT pesados e distorção de tubo processados diretamente em C++.
2. **Multiplayer (Netplay)**: Emular o cabo link via Wi-Fi Direct para GameBoy e SNES.
3. **Galeria de Conquistas**: Integrar conquistas RetroAchievements via API nativa.

## 🐞 4. Riscos Monitorados
- **Google API Quotas**: Monitorar o uso do Drive para evitar bloqueios de API em larga escala.
- **Android 15**: Testar novas regras de vibração (Haptics) e gerenciamento de energia.
