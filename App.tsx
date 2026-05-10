import 'react-native-gesture-handler';
import "./global.css";
import React, { useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar, View, ActivityIndicator } from 'react-native';

// Telas
import TelaInicial from './app/(tabs)/index';
import Biblioteca from './app/(tabs)/biblioteca';
import Configuracoes from './app/(tabs)/configuracoes';
import DetalhesJogo from './app/detalhes-jogo';
import Emulador from './app/emulador';
import Busca from './app/busca';

// Componentes
import RomPreloadSplash from './components/RomPreloadSplash';
import { IconSymbol } from './components/ui/icon-symbol';
import { ProvedorEmulacao } from './lib/contexto-emulacao';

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

export default function App() {
  const [romPreloadComplete, setRomPreloadComplete] = useState(false);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        {!romPreloadComplete ? (
          <RomPreloadSplash
            onComplete={() => {
              setRomPreloadComplete(true);
            }}
          />
        ) : (
          <ProvedorEmulacao>
            <NavigationContainer>
              <StatusBar barStyle="light-content" backgroundColor="#000" />
              <Stack.Navigator screenOptions={{ headerShown: false }}>
                <Stack.Screen name="Tabs" component={TabNavigator} />
                <Stack.Screen name="DetalhesJogo" component={DetalhesJogo} />
                <Stack.Screen name="Emulador" component={Emulador} />
                <Stack.Screen name="Busca" component={Busca} />
              </Stack.Navigator>
            </NavigationContainer>
          </ProvedorEmulacao>
        )}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
