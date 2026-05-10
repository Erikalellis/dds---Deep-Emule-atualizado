# 🚀 Guia de Integração - ROM Preload

## 📋 Dependências Necessárias

```bash
# ZIP extraction
npm install react-native-zip-archive
# ou
yarn add react-native-zip-archive

# File system (deve estar instalado)
npm install react-native-fs
```

Se usando pnpm:

```bash
pnpm add react-native-zip-archive react-native-fs
```

## 🔧 Instalação do Podfile (iOS)

```bash
cd ios
pod install
cd ..
```

## 📱 Integração no App.tsx

### Opção 1: Splash Screen (Recomendado)

```typescript
// App.tsx
import React, { useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import RomPreloadSplash from './components/RomPreloadSplash';
import MainNavigator from './navigation/MainNavigator';

export default function App() {
  const [romReady, setRomReady] = useState(false);

  if (!romReady) {
    return (
      <RomPreloadSplash
        onComplete={() => setRomReady(true)}
      />
    );
  }

  return (
    <NavigationContainer>
      <MainNavigator />
    </NavigationContainer>
  );
}
```

### Opção 2: Background Hook

```typescript
// App.tsx
import React, { useEffect } from 'react';
import { useRomPreload } from './hooks/useRomPreload';

export default function App() {
  const { initialized, loading, error } = useRomPreload();

  useEffect(() => {
    if (initialized && !loading) {
      console.log('✓ ROMs carregadas!');
    }
    if (error) {
      console.error('✗ Erro no preload:', error);
    }
  }, [initialized, loading, error]);

  // ... seu app
}
```

## 🎮 Usando em Componentes

### Exibir Lista de ROMs

```typescript
import { useRomPreload } from '../hooks/useRomPreload';
import { FlatList, Text, TouchableOpacity } from 'react-native';

export const GamesScreen = () => {
  const { initialized, loading, stats, romsByConsole } = useRomPreload();

  if (loading) return <ActivityIndicator />;
  if (!initialized) return <Text>Falha ao carregar</Text>;

  return (
    <FlatList
      data={Object.entries(romsByConsole)}
      keyExtractor={([console]) => console}
      renderItem={({ item: [console, roms] }) => (
        <View key={console}>
          <Text style={styles.consoleTitle}>{console}</Text>
          <FlatList
            data={roms}
            keyExtractor={rom => rom}
            renderItem={({ item: rom }) => (
              <TouchableOpacity
                onPress={() => playGame(console, rom)}
                style={styles.romItem}
              >
                <Text>{rom}</Text>
              </TouchableOpacity>
            )}
          />
        </View>
      )}
    />
  );
};
```

### Mostrar Estatísticas

```typescript
const { stats } = useRomPreload();

return (
  <Text>
    Total de Jogos: {stats?.totalROMs} 🎮
    Consoles: {stats?.totalConsoles} 📺
  </Text>
);
```

## 🔍 Estrutura de Caminhos

Após inicialização, as ROMs estarão em:

**Android:**

```
/data/data/com.deepdarkness.deepemule/files/Documents/roms/
├── gameboy_advance/
│   ├── Pokemon - Fire Red Version (U).rom
│   └── Pokemon - Leaf Green Verson (U).rom
├── sega_master_system/
│   └── Ace of Aces (UE) [!].rom
└── sega_mega_drive_sega_genesis/
    └── G-LOC Air Battle (JUE) [b1].rom
```

**iOS:**

```
/var/mobile/Containers/Data/Documents/roms/
├── gameboy_advance/
├── sega_master_system/
└── sega_mega_drive_sega_genesis/
```

## 🛠️ Funções Disponíveis

### Service (romPreloadService.ts)

```typescript
// Inicializar preload (executado automaticamente no boot)
await initializeRomPreload()
// Returns: { success: boolean; romsExtracted: number; error?: string; }

// Verificar se preload foi feito
const done = await isRomPreloadDone()

// Limpar preparação e reinicializar na próxima vez
await clearRomPreload()

// Obter estatísticas de ROMs
const stats = await getRomStats()
// Returns: { totalConsoles: number; totalROMs: number; byConsole: Record<string, number> }

// Listar ROMs por console
const roms = await getRomsByConsole('gameboy_advance')
// Returns: Record<string, string[]>

// Obter caminho base de ROMs
const path = getRomsBasePath()
```

### Hook (useRomPreload.ts)

```typescript
const {
  initialized,      // boolean - Preload completou com sucesso
  loading,          // boolean - Está carregando
  error,            // string | null - Mensagem de erro
  stats,            // RomStats | null - { totalConsoles, totalROMs, byConsole }
  romsByConsole,    // Record<string, string[]> - ROMs agrupadas por console
  retry,            // () => Promise<void> - Tentar novamente se houver erro
  refresh,          // () => Promise<void> - Recarregar dados
  reset,            // () => Promise<void> - Limpar tudo e reinicializar
} = useRomPreload();
```

## 📝 Exemplos Completos

### Exemplo 1: Splash Customizado

```typescript
import RomPreloadSplash from './components/RomPreloadSplash';

const App = () => {
  return <RomPreloadSplash onComplete={() => console.log('Pronto!')} />;
};
```

### Exemplo 2: Gerenciador de ROMs

```typescript
import { useRomPreload } from './hooks/useRomPreload';

export const RomManager = () => {
  const { stats, romsByConsole, reset, refresh } = useRomPreload();

  return (
    <View>
      <Text>Total: {stats?.totalROMs} jogos</Text>
      {Object.entries(romsByConsole).map(([console, roms]) => (
        <Text key={console}>{console}: {roms.length} jogos</Text>
      ))}
      <Button title="Recarregar" onPress={refresh} />
      <Button title="Reset" onPress={reset} />
    </View>
  );
};
```

## ⚠️ Troubleshooting

### Problema: "Cannot find module react-native-zip-archive"

```bash
# Solução
npm install react-native-zip-archive
npx pod-install  # iOS
npm run android  # Android
```

### Problema: Preload não está funcionando

```typescript
// Debug - adicione no App.tsx
import { initializeRomPreload } from './services/romPreloadService';

useEffect(() => {
  (async () => {
    const result = await initializeRomPreload();
    console.log('ROM Preload Result:', result);
  })();
}, []);
```

### Problema: ROMs aparecem vazias

```bash
# Verificar se preload foi criado
cd android/app/src/main/assets
ls -la preload-roms/

# Se vazio, reconstruir:
./gradlew clean assembleDebug
```

## 📊 Tamanho do APK

| Componente     | Tamanho   |
|----------------|-----------|
| Base APK       | ~50MB     |
| 4 ROMs Preload | ~20MB     |
| **Total**      | **~70MB** |

Para adicionar mais ROMs sem aumentar muito o APK, considere:

1. Implementar download on-demand
2. Usar CDN para ROMs maiores
3. Distribuir em app bundle (Play Store)

## 🚀 Próximos Passos

1. ✅ Integrar splash screen no App.tsx
2. ✅ Testar preload em primeiro boot
3. ✅ Adicionar mais ROMs de exemplo
4. ✅ Implementar UI de gerenciamento de ROMs
5. ✅ Adicionar suporte a download de ROMs

---

**Documentação Completa**: Ver `ROMS_STRUCTURE.md`

