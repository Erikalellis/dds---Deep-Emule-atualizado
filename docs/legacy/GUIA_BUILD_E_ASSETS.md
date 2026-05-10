# 🛠️ Guia de Build e Gestão de Assets - Deep Emule

Este guia descreve como compilar o projeto e gerenciar os recursos externos (núcleos, overlays e imagens).

## 1. Preparação do Ambiente Python
Muitas tarefas de automação utilizam Python 3. Certifique-se de ter as dependências:
```bash
pip install requests
```

## 2. Gerenciamento de Núcleos (Cores)
O emulador utiliza núcleos binários do Libretro (.so).
- **Script**: `download_cores.py` (Localizado na raiz ou use comandos manuais).
- **Destino**: `android/app/src/main/jniLibs/arm64-v8a/`
- **Comando**:
  ```bash
  python download_cores.py
  ```
- **Manifesto**: O arquivo `cores_manifest.json` é gerado automaticamente para que o app reconheça os motores disponíveis offline.

## 3. Overlays e Gamepads
Para baixar controles visuais profissionais:
- **Script**: `download_overlays.py`
- **Fontes**: Libretro Overlays e PocketArch.
- **Destino**: `android/app/src/main/assets/overlays/`

## 4. Importação de Imagens Locais
Para trazer suas fotos e fundos personalizados para o app:
- **Script**: `import_local_assets.py`
- **Origem padrão**: `C:\Users\robso\Downloads\Nova pasta`
- **Funcionamento**: O script separa automaticamente arquivos com nome 'bg' ou 'skin' para a pasta nativa de skins.

## 5. Processo de Build do APK
Devido ao uso de Native Modules pesados (Reanimated, Libretro), siga estes passos no Windows:

### Passo A: Mapear drive virtual (Evitar MAX_PATH)
```powershell
subst S: "C:\Caminho\Para\Seu\Projeto"
S:
```

### Passo B: Gerar Bundle JS (Offline Mode)
```bash
npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output android/app/src/main/assets/index.android.bundle --assets-dest android/app/src/main/res --reset-cache
```

### Passo C: Compilar
```bash
cd android
.\gradlew.bat assembleDebug
```

O APK final estará em: `S:\android\app\build\outputs\apk\debug\deepEmule.apk`
