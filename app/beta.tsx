import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  StyleSheet,
  StatusBar
} from 'react-native';
import { betaManager } from '@/lib/betaAccess';
import { Colors } from '@/theme/designSystem';

/**
 * Deep Emule 2026 - Tela de Acesso Beta
 * Bloqueia o uso do app até que um código válido de 16 dígitos seja inserido.
 */
export default function BetaScreen({ onValidated }: { onValidated: () => void }) {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);

  const handleValidate = async () => {
    const rawCode = code.replace(/-/g, '').trim();

    if (rawCode.length !== 16) {
      Alert.alert('Erro', 'O código deve ter 16 caracteres.');
      return;
    }

    setLoading(true);
    const success = await betaManager.validateCode(rawCode);
    setLoading(false);

    if (success) {
      Alert.alert('Sucesso!', 'Código validado com sucesso. Bem-vindo ao Beta!');
      onValidated();
    } else {
      Alert.alert('Acesso Negado', 'Código inválido ou já utilizado.');
    }
  };

  const formatInput = (text: string) => {
    const cleaned = text.replace(/[^A-Z0-9]/gi, '').toUpperCase();
    let formatted = cleaned;
    if (cleaned.length > 4) {
      formatted = cleaned.match(/.{1,4}/g)?.join('-') || cleaned;
    }
    setCode(formatted);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" hidden />

      <View style={styles.content}>
        <View style={styles.header}>
           <Text style={styles.headerTitle}>DEEP</Text>
           <Text style={styles.headerTitleAccent}>EMULE</Text>
        </View>

        <View style={styles.badge}>
           <Text style={styles.badgeText}>ACESSO ANTECIPADO 2026</Text>
        </View>

        <Text style={styles.description}>
           ESTA É UMA VERSÃO DE ELITE LIMITADA. IDENTIFIQUE-SE PARA LIBERAR O MOTOR JNI.
        </Text>

        <View style={styles.inputCard}>
          <Text style={styles.inputLabel}>CÓDIGO DE ATIVAÇÃO</Text>
          <TextInput
            style={styles.input}
            placeholder="XXXX-XXXX-XXXX-XXXX"
            placeholderTextColor="#27272a"
            value={code}
            onChangeText={formatInput}
            maxLength={19}
            autoCapitalize="characters"
            autoCorrect={false}
          />
        </View>

        <TouchableOpacity
          style={styles.button}
          onPress={handleValidate}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.buttonText}>ATIVAR LICENÇA ELITE</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.footer}>
          DEEP DARKNESS STUDIOS © 2026 • PLATINUM BUILD
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    padding: 32,
  },
  content: {
    alignItems: 'center',
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  headerTitle: {
    color: '#FFF',
    fontSize: 48,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: -2,
  },
  headerTitleAccent: {
    color: Colors.primary,
    fontSize: 48,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: -2,
  },
  badge: {
    backgroundColor: 'rgba(16, 124, 16, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: Colors.primary,
    marginBottom: 32,
  },
  badgeText: {
    color: Colors.primary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 2,
  },
  description: {
    color: '#a1a1aa',
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 20,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 48,
  },
  inputCard: {
    width: '100%',
    backgroundColor: '#09090b',
    padding: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#18181b',
    marginBottom: 24,
  },
  inputLabel: {
    color: '#52525b',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 2,
    marginBottom: 12,
    textAlign: 'center',
  },
  input: {
    color: '#FFF',
    fontSize: 24,
    textAlign: 'center',
    fontWeight: '900',
    letterSpacing: 2,
    fontFamily: 'monospace',
  },
  button: {
    width: '100%',
    backgroundColor: Colors.primary,
    paddingVertical: 20,
    borderRadius: 8,
    alignItems: 'center',
    elevation: 8,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  buttonText: {
    color: '#FFF',
    fontWeight: '900',
    fontSize: 14,
    fontStyle: 'italic',
    letterSpacing: 2,
  },
  footer: {
    marginTop: 64,
    color: '#27272a',
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 3,
  }
});
