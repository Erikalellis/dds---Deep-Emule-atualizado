import React, { useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import RomPreloadSplash from './components/RomPreloadSplash';
import MainNavigator from './app/(tabs)'; // Ajuste conforme sua estrutura

/**
 * Aplicação Principal com Preload de ROMs
 *
 * No primeiro boot, exibe splash de preload enquanto extrai
 * as ROMs embutidas no APK. Depois disso, carrega normalmente.
 */
export default function App() {
  // Estado para controlar se preload foi concluído
  const [romPreloadComplete, setRomPreloadComplete] = useState(false);

  // Enquanto preload não estiver completo, mostrar splash
  if (!romPreloadComplete) {
    return (
      <RomPreloadSplash
        onComplete={() => {
          console.log('✓ ROM Preload Complete - Initializing App');
          setRomPreloadComplete(true);
        }}
      />
    );
  }

  // App normal depois do preload
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <NavigationContainer>
          <MainNavigator />
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/* ============================================================================
   VARIAÇÕES / USO AVANÇADO
   ============================================================================ */

/**
 * OPÇÃO 2: Com Provider Context para compartilhar ROM stats globalmente
 */

// import { createContext, useContext } from 'react';
//
// interface RomContextType {
//   stats: any;
//   romsByConsole: Record<string, string[]>;
//   isLoading: boolean;
// }
//
// const RomContext = createContext<RomContextType | undefined>(undefined);
//
// export const RomProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
//   const { stats, romsByConsole, loading } = useRomPreload();
//
//   return (
//     <RomContext.Provider value={{ stats, romsByConsole, isLoading: loading }}>
//       {children}
//     </RomContext.Provider>
//   );
// };
//
// export const useRomContext = () => {
//   const context = useContext(RomContext);
//   if (!context) {
//     throw new Error('useRomContext must be used within RomProvider');
//   }
//   return context;
// };

// // App.tsx com Provider
// export default function App() {
//   const [romReady, setRomReady] = useState(false);
//
//   if (!romReady) {
//     return <RomPreloadSplash onComplete={() => setRomReady(true)} />;
//   }
//
//   return (
//     <GestureHandlerRootView style={{ flex: 1 }}>
//       <SafeAreaProvider>
//         <RomProvider>
//           <NavigationContainer>
//             <MainNavigator />
//           </NavigationContainer>
//         </RomProvider>
//       </SafeAreaProvider>
//     </GestureHandlerRootView>
//   );
// }

/**
 * OPÇÃO 3: Com módulo de debug para testing
 */

// if (__DEV__) {
//   import('./debug/RomDebugger').then(({ RomDebugger }) => {
//     // RomDebugger fornece botões para testar preload
//   });
// }

/* ============================================================================
   ESTRUTURA DO PROJETO
   ============================================================================ */

// app/
// ├── (tabs)/
// │   └── index.tsx (MainNavigator)
// ├── detalhes-jogo.tsx
// ├── emulador.tsx
//
// components/
// ├── RomPreloadSplash.tsx (🆕)
// └── ...
//
// services/
// ├── romPreloadService.ts (🆕)
// └── ...
//
// hooks/
// ├── useRomPreload.ts (🆕)
// └── ...
//
// App.tsx (ESTE ARQUIVO - MODIFICADO)
// index.js

