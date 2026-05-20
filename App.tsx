import 'react-native-gesture-handler';
import React, { useState, useEffect } from 'react';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar, ActivityIndicator } from 'react-native';

// Telas
import TelaInicial from './app/(tabs)/index';
import Biblioteca from './app/(tabs)/biblioteca';
import Configuracoes from './app/(tabs)/configuracoes';
import DetalhesJogo from './app/detalhes-jogo';
import Emulador from './app/emulador';
import Busca from './app/busca';
import BetaScreen from './app/beta';
import MapeamentoControles from './app/mapeamento-controles';

// Componentes e Libs
import RomPreloadSplash from './components/RomPreloadSplash';
import { UpdateModal } from './components/UpdateModal';
import { IconSymbol } from './components/ui/icon-symbol';
import { ProvedorEmulacao } from './lib/contexto-emulacao';
import { betaManager } from './lib/betaAccess';
import { updateService as updateManager, UpdateInfo } from './services/updateService';

import { StyledView as View, StyledText as Text } from './components/styled';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#0A0A0A',
          borderTopColor: '#1A1A1A',
          paddingBottom: 5,
          height: 60,
        },
        tabBarActiveTintColor: '#FFD700',
        tabBarInactiveTintColor: '#666',
      }}
    >
      <Tab.Screen
        name="Home"
        component={TelaInicial}
        options={{
          tabBarLabel: 'Início',
          tabBarIcon: ({ color }) => <IconSymbol name="home" size={24} color={color} />,
        }}
      />
      <Tab.Screen
        name="Biblioteca"
        component={Biblioteca}
        options={{
          tabBarLabel: 'Biblioteca',
          tabBarIcon: ({ color }) => <IconSymbol name="library-books" size={24} color={color} />,
        }}
      />
      <Tab.Screen
        name="Configuracoes"
        component={Configuracoes}
        options={{
          tabBarLabel: 'Ajustes',
          tabBarIcon: ({ color }) => <IconSymbol name="settings" size={24} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}

const BUNDLE_MARKER = "STYLING_FIX_V3_5_2";

export default function App() {
  const [romPreloadComplete, setRomPreloadComplete] = useState(false);
  const [hasBetaAccess, setHasBetaAccess] = useState<boolean | null>(null);
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);

  useEffect(() => {
    // Configurar listener de atualização
    updateManager.setListener((info) => setUpdateInfo(info));

    const initApp = async () => {
      // 1. Verificar Updates em background
      updateManager.checkForUpdates();

      // 2. Verificar Acesso Beta
      const access = await betaManager.checkAccess();
      setHasBetaAccess(access);
    };
    initApp();
  }, []);

  // Enquanto verifica o acesso beta
  if (hasBetaAccess === null) {
    return (
      <View style={{ flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#00F0FF" />
      </View>
    );
  }

  // Se não tem acesso, mostra tela de validação
  if (!hasBetaAccess) {
    return (
      <SafeAreaProvider>
        <BetaScreen onValidated={() => setHasBetaAccess(true)} />
      </SafeAreaProvider>
    );
  }

  // Se tem acesso, procede para o preload e o app
  if (!romPreloadComplete) {
    return (
      <RomPreloadSplash
        onComplete={() => {
          setRomPreloadComplete(true);
        }}
      />
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#000000' }}>
      <SafeAreaProvider style={{ flex: 1, backgroundColor: '#000000' }}>
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 10, backgroundColor: '#00F0FF', zIndex: 9999 }} />
        <ProvedorEmulacao>
          <NavigationContainer theme={{
            ...DarkTheme,
            colors: {
              ...DarkTheme.colors,
              primary: '#00F0FF',
              background: '#000',
              card: '#0A0A0A',
              text: '#FFF',
              border: '#1A1A1A',
              notification: '#FF4444',
            }
          }}>
            <StatusBar barStyle="light-content" backgroundColor="#000" />
            <Stack.Navigator screenOptions={{ headerShown: false }}>
              <Stack.Screen name="Tabs" component={TabNavigator} />
              <Stack.Screen name="DetalhesJogo" component={DetalhesJogo} />
              <Stack.Screen name="Emulador" component={Emulador} />
              <Stack.Screen name="Busca" component={Busca} />
              <Stack.Screen name="MapeamentoControles" component={MapeamentoControles} />
            </Stack.Navigator>

            <UpdateModal
              visible={!!updateInfo}
              updateInfo={updateInfo}
              onClose={() => setUpdateInfo(null)}
            />
          </NavigationContainer>
        </ProvedorEmulacao>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
