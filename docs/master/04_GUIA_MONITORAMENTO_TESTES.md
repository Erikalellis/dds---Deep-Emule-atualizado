# 🔍 Guia de Monitoramento e Testes - DeepEmule

Este guia descreve como utilizar as ferramentas do Android Studio para monitorar a performance e depurar erros no DeepEmule.

## 1. Monitoramento via Android Studio (Logcat)
O Logcat é essencial para ver o que o motor C++ e o JavaScript estão fazendo.
- **Filtro Recomendado**: Digite `LibretroBridge|EmuladorLibretro|ReactNativeJS` na barra de busca do Logcat.
- **Logs de Performance**: O motor C++ emite logs de FPS a cada 300 frames: `[VIDEO_CALLBACK] count=...`.
- **Erros Críticos**: Busque por `E/LibretroBridge` ou `FATAL EXCEPTION`.

## 2. Depuração em Tempo Real
Para depurar o código JavaScript (React Native):
1. No Android Studio, abra o **Terminal** inferior.
2. Rode o Metro Bundler: `npx react-native start --reset-cache`.
3. No celular, agite o aparelho e selecione **"Debug with Chrome"** ou use o **Flipper**.

## 3. Testes Automatizados (Próximos Passos)
O projeto está preparado para a integração com **Appium** ou **Detox** para testes de interface automáticos.
- Atualmente, utilizamos o **Logcat** para validar se o `Auto-Save` disparou corretamente:
  - Busque por: `[Emulador] Executando auto-save antes de sair...`

## 4. Build e Deployment Automático
Sempre utilize o comando `adb push` para enviar o APK gerado para o celular de teste:
```bash
adb install -r android/app/build/outputs/apk/debug/DeepEmule.apk
```
O parâmetro `-r` garante que os dados de save (Firebase/Local) sejam preservados.

---
*Deep Darkness Studios - Where shadows become games.*
