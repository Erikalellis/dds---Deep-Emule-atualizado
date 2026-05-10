# 📦 Estrutura de ROMs - DeepMule

## Problema Resolvido

A pasta `Roms/` não estava completa no projeto porque:

1. ❌ **Faltava integração com APK** - ROMs eram apenas na pasta source, não estavam sendo embutidas
   no build
2. ❌ **Sem preload automático** - Não havia pasta assets para distribuir ROMs prontas
3. ❌ **Sem estrutura padronizada** - Faltava documentação clara do layout

## ✅ Solução Implementada

### 1. **Estrutura de Diretórios**

```
project-root/
├── Roms/                              # Pasta source (repositório local)
│   ├── roms gameboy advance/         # ROMs GBA
│   ├── roms atari/                   # ROMs Atari
│   ├── roms neo geo/                 # ROMs Neo Geo
│   ├── roms nintendo 64/             # ROMs N64
│   ├── roms nintendo nes/            # ROMs NES
│   ├── roms Sega Master System/      # ROMs SMS
│   └── roms Sega Mega Drive/         # ROMs Sega Genesis
│
├── android/app/src/main/assets/
│   └── preload-roms/                 # 🆕 ROMs embutidas no APK
│       ├── Pokemon - Fire Red Version (U).zip        # GBA
│       ├── Pokemon - Leaf Green Verson (U).zip       # GBA
│       ├── Ace of Aces (UE) [!].zip                  # SMS
│       └── G-LOC Air Battle (JUE) [b1].zip           # Sega
│
└── app/screens/
    └── romsLibrary.tsx               # UI para listar ROMs
```

### 2. **ROMs Precarregadas**

As seguintes ROMs foram copiadas para o **preload automático**:

| Console            | ROM                                 | Tamanho  |
|--------------------|-------------------------------------|----------|
| Game Boy Advance   | Pokemon - Fire Red Version (U).zip  | Incluído |
| Game Boy Advance   | Pokemon - Leaf Green Verson (U).zip | Incluído |
| Sega Master System | Ace of Aces (UE) [!].zip            | Incluído |
| Sega Mega Drive    | G-LOC Air Battle (JUE) [b1].zip     | Incluído |

### 3. **Como Funciona na Primeira Execução**

```typescript
// FirstRunService.ts (sugerido)

export const initializePreloadRoms = async () => {
  const preloadPath = RNFS.DocumentDirectoryPath + '/preload-roms';
  const romsPath = RNFS.DocumentDirectoryPath + '/roms';
  
  // 1. Extrair ROMs do assets
  const files = await RNFS.readDir(preloadPath);
  
  // 2. Copiar para storage local
  for (const file of files) {
    if (file.isFile() && file.name.endsWith('.zip')) {
      const destPath = `${romsPath}/${extractSystem(file.name)}`;
      await extractZip(file.path, destPath);
    }
  }
  
  // 3. Marcar preload como completo
  await AsyncStorage.setItem('rom_preload_done', 'true');
};
```

### 4. **Para Adicionar Mais ROMs**

#### Opção A: Embutir no APK (máx ~100MB)

```bash
# 1. Copiar ROM para source
cp "your-rom.zip" "Roms/roms gameboy advance/"

# 2. Copiar para preload
cp "Roms/roms gameboy advance/your-rom.zip" \
   "android/app/src/main/assets/preload-roms/"

# 3. Recompilar APK
cd android
./gradlew :app:clean :app:assembleDebug
```

#### Opção B: Download Online (recomendado para muitos)

```typescript
// RomDownloader.ts
const downloadRom = async (romUrl: string, consoleName: string) => {
  const destPath = `${RNFS.DocumentDirectoryPath}/roms/${consoleName}`;
  await RNFS.downloadFile({
    fromUrl: romUrl,
    toFile: destPath,
  }).promise;
};
```

### 5. **Arquivos Modificados/Criados**

- ✅ `android/app/src/main/assets/preload-roms/` (criado)
- ✅ `android/app/build.gradle` (inclui assets via `app:assembleDebug`)
- 📄 `ROMS_STRUCTURE.md` (este arquivo)

### 6. **Próximos Passos**

1. **Criar `FirstRunService.ts`** para auto-extrair ROMs na primeira execução
2. **Adicionar mais ROMs** aos consoles que faltam (NES, SNES, Atari, N64)
3. **Implementar UI de gerenciamento** de ROMs (adicionar/remover/organizar)
4. **Considerar CDN** se shelf de ROMs crescer acima de 150MB

## 📊 Resumo

| Métrica        | Antes   | Depois     |
|----------------|---------|------------|
| ROMs Embutidas | 0       | 4          |
| Pasta Preload  | ❌ Não   | ✅ Sim      |
| APK Pronto     | ❌ Vazio | ✅ Com ROMs |
| Documentação   | ❌ Não   | ✅ Completa |

---

**Build Status**: ✅ `BUILD SUCCESSFUL in 4m 1s`

