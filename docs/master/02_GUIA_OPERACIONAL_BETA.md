# 🚀 Guia Operacional Beta - Distribuição e Build

Guia prático para gerar o app, distribuir para os 50 testadores e manter o sistema.

## 📦 1. Como Gerar o APK (Passo a Passo)
Sempre utilize o drive virtual `S:` para evitar erros de caminho longo no Windows.

1. **Geração do Bundle**: `npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output android/app/src/main/assets/index.android.bundle --assets-dest android/app/src/main/res --reset-cache`
2. **Sincronização**: `npx react-native-asset` (Fontes e Ícones).
3. **Build**: `./gradlew clean assembleRelease --no-daemon`

## 🔑 2. Gestão de Testadores (50 Códigos)
- **Arquivo de Referência**: `docs/master/beta_codes.txt` (Lista para envio).
- **Monitoramento**: No Console do Firebase -> Realtime Database, você verá:
  - `used: true/false`
  - `deviceId`: ID do celular do testador.
  - `model`: Ex: "Samsung SM-G991B".

## 🔄 3. Lançando Atualizações (Update OTA)
Para atualizar o app dos testadores sem mandar um novo APK manualmente:
1. Suba o novo APK para o **GitHub Releases**.
2. Atualize o arquivo `update.json` no seu repo com o novo `versionCode` e o link do APK.
3. O app dos testadores mostrará o modal Cyberpunk de "Update Disponível".

## 📂 4. Localização de ROMs e BIOS
- **Pasta Padrão**: `Android/data/com.deepdarkness.deepemule/files/roms`
- **Sistemas Críticos**: PS1 e Sega CD exigem arquivos de BIOS na pasta `system`.
