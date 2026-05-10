# 🗺️ Roadmap de Evolução - Versão 1.0 (Final)

O que temos, o que falta e como chegaremos no "Pleno Funcionamento".

## ✅ 1. O que já fazemos (Concluído)
- Emulação estável de 8 consoles clássicos.
- Interface 100% Cyberpunk com animações neon.
- Bloqueio de acesso por código vinculado ao hardware.
- Auto-Save ao sair e Auto-Resume ao abrir.
- Galeria de Overlays (controles visuais) completa.

## 🚧 2. O que estamos fazendo agora (Prioridade)
- **Aprimoramento de Controles Bluetooth**: Finalizar o listener nativo para que o mapeamento de botões físicos salve o perfil do usuário.
- **Sincronização de Áudio**: Ajustar o buffer do Oboe para eliminar pequenos estalos em aparelhos intermediários.

## 🚀 3. Visão de Futuro (Fases 2 e 3)
1. **Cloud Save (Google Drive)**: Sincronizar o Slot 9 entre aparelhos diferentes do mesmo usuário.
2. **Sistema de Shaders Realista**: Implementar filtros de distorção de tubo e scanlines mais pesados via C++.
3. **Multiplayer via Local Link**: Permitir que dois testadores joguem via Wi-Fi Direct.

## 🐞 4. Pontos de Atenção (Riscos)
- **Compatibilidade Android 15**: Testar novas restrições de permissão de "Arquivos e Mídia".
- **Performance N64**: Otimizar o plugin GLES3 para aparelhos sem suporte a Vulkan.
