import './global.css';

import React from 'react';
import {
  DefaultTheme,
  LinkingOptions,
  NavigationContainer,
  NavigatorScreenParams,
} from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Platform, View, Text, ScrollView, ActivityIndicator, TouchableOpacity, BackHandler } from 'react-native';
import { errorHandler } from '@/lib/errorHandler';

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null; errorCount: number }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null, errorCount: 0 };
  }

  static getDerivedStateFromError(error: Error) {
    return { error, errorCount: (this.state?.errorCount || 0) + 1 };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    errorHandler.log(error, {
      componentStack: info.componentStack,
      errorCount: this.state.errorCount,
    }, 'critical');
  }

  render() {
    if (this.state.error) {
      return (
        <View style={{ flex: 1, backgroundColor: '#600', padding: 24, justifyContent: 'center' }}>
          <Text style={{ color: '#fff', fontSize: 18, fontWeight: 'bold', marginBottom: 12 }}>
            ⚠️ Erro Crítico #{this.state.errorCount}
          </Text>
          <ScrollView>
            <Text style={{ color: '#fdd', fontSize: 13 }}>
              {this.state.error.message}
            </Text>
            <TouchableOpacity
              style={{ marginTop: 20, padding: 12, backgroundColor: '#00F0FF', borderRadius: 8 }}
              onPress={() => this.setState({ error: null })}
            >
              <Text style={{ textAlign: 'center', fontWeight: 'bold', color: '#000' }}>Tentar Novamente</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      );
    }
    return this.props.children;
  }
}

import { ProvedorEmulacao } from '@/lib/contexto-emulacao';
import { HapticTab } from '@/components/haptic-tab';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useColors } from '@/hooks/use-colors';
import { permissionsManager } from '@/lib/permissions';
import { useEffect, useState } from 'react';

import TelaInicial from './app/(tabs)/index';
import Biblioteca from './app/(tabs)/biblioteca';
import Configuracoes from './app/(tabs)/configuracoes';
import DetalhesJogo from './app/detalhes-jogo';
import Emulador from './app/emulador';
import RomPreloadSplash from './components/RomPreloadSplash';
import type { ScannedGame } from './services/romScanner';

export type TabsParamList = {
  Inicio: undefined;
  Biblioteca: { sistema?: string } | undefined;
  Configuracoes: undefined;
};

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabsParamList> | undefined;
  DetalhesJogo: {
    idJogo?: string;
    game?: ScannedGame;
    sharedElementId?: string;
  };
  Emulador: {
    idJogo?: string;
    titulo?: string;
    romPath: string;
    coreId?: string;
  };
};

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: '#0A0A0A',
    card: '#0A0A0A',
    border: '#333333',
    primary: '#00F0FF',
    text: '#FFFFFF',
    notification: '#FF0000',
  },
};

const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['deepemule://', 'com.deepdarkness.deepemule://'],
  config: {
    screens: {
      Tabs: {
        screens: {
          Inicio: 'inicio',
          Biblioteca: 'biblioteca',
          Configuracoes: 'configuracoes',
        },
      },
      DetalhesJogo: 'detalhes-jogo/:idJogo',
      Emulador: 'emulador',
    },
  },
};

const Tab = createBottomTabNavigator<TabsParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

function TabsNavigator() {
  const cores = useColors();
  const margens = useSafeAreaInsets();
  const preenchimentoInferior = Platform.OS === 'web' ? 12 : Math.max(margens.bottom, 8);
  const alturaBarraAbas = 56 + preenchimentoInferior;

  return (
    <Tab.Navigator
      initialRouteName="Inicio"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: cores.primary,
        tabBarButton: (props) => <HapticTab {...props} />,
        tabBarStyle: {
          paddingTop: 8,
          paddingBottom: preenchimentoInferior,
          height: alturaBarraAbas,
          backgroundColor: cores.background,
          borderTopColor: cores.border,
          borderTopWidth: 0.5,
        },
      }}
    >
      <Tab.Screen
        name="Inicio"
        component={TelaInicial}
        options={{
          title: 'Início',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="home" color={color} />,
        }}
      />
      <Tab.Screen
        name="Biblioteca"
        component={Biblioteca}
        options={{
          title: 'Biblioteca',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="library-books" color={color} />,
        }}
      />
      <Tab.Screen
        name="Configuracoes"
        component={Configuracoes}
        options={{
          title: 'Configurações',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="settings" color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  const [permissionsOk, setPermissionsOk] = useState(false);
  const [preloadDone, setPreloadDone] = useState(false);

  useEffect(() => {
    permissionsManager.requestAllPermissions().then(setPermissionsOk);
  }, []);

  if (!permissionsOk) {
    return (
      <SafeAreaProvider>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0A0A0A' }}>
          <ActivityIndicator size="large" color="#00F0FF" />
          <Text style={{ color: '#fff', fontSize: 16, marginTop: 20 }}>
            ⏳ Solicitando permissões...
          </Text>
        </View>
      </SafeAreaProvider>
    );
  }

  if (!preloadDone) {
    return (
      <ErrorBoundary>
        <RomPreloadSplash
          onComplete={() => setPreloadDone(true)}
          onError={(err) => {
            console.warn('Aviso: Preload falhou (continuando)', err);
            setPreloadDone(true); // Continuar mesmo com erro
          }}
        />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <ProvedorEmulacao>
          <NavigationContainer linking={linking} theme={theme}>
            <Stack.Navigator
              initialRouteName="Tabs"
              screenOptions={{
                headerShown: false,
              }}
            >
              <Stack.Screen name="Tabs" component={TabsNavigator} />
              <Stack.Screen name="DetalhesJogo" component={DetalhesJogo} />
              <Stack.Screen name="Emulador" component={Emulador} />
            </Stack.Navigator>
          </NavigationContainer>
        </ProvedorEmulacao>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}

