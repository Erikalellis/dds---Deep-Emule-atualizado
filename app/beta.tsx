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
import { useColors } from '@/hooks/use-colors';

/**
 * Deep Emule 2026 - Tela de Acesso Beta
 * Bloqueia o uso do app até que um código válido de 16 dígitos seja inserido.
 */
export default function BetaScreen({ onValidated }: { onValidated: () => void }) {
  const colors = useColors();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);

  const handleValidate = async () => {
    // Formato esperado: XXXX-XXXX-XXXX-XXXX ou XXXXXXXXXXXXXXXX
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
      Alert.alert('Acesso Negado', 'Código inválido, já utilizado ou erro de conexão.');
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
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="light-content" />

      <View style={styles.content}>
        <View style={[styles.logoCircle, { borderColor: colors.primary }]}>
          <Text style={[styles.logoIcon, { color: colors.primary }]}>👾</Text>
        </View>

        <Text style={[styles.title, { color: colors.text }]}>DEEP EMULE</Text>
        <Text style={[styles.subtitle, { color: colors.secondary }]}>PROGRAMA BETA 2026</Text>

        <Text style={[styles.description, { color: colors.textMuted }]}>
          Este é um acesso antecipado limitado a 50 testadores.
          Por favor, insira o código recebido pelo desenvolvedor.
        </Text>

        <View style={styles.inputContainer}>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.card }]}
            placeholder="XXXX-XXXX-XXXX-XXXX"
            placeholderTextColor="#444"
            value={code}
            onChangeText={formatInput}
            maxLength={19}
            autoCapitalize="characters"
            autoCorrect={false}
          />
        </View>

        <TouchableOpacity
          style={[styles.button, { backgroundColor: colors.primary }]}
          onPress={handleValidate}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#000" />
          ) : (
            <Text style={styles.buttonText}>ATIVAR ACESSO</Text>
          )}
        </TouchableOpacity>

        <Text style={[styles.footer, { color: colors.textMuted }]}>
          Deep Darkness Studios © 2026
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 30,
  },
  content: {
    alignItems: 'center',
    width: '100%',
  },
  logoCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  logoIcon: {
    fontSize: 50,
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: 'bold',
    letterSpacing: 4,
    marginBottom: 30,
  },
  description: {
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 40,
  },
  inputContainer: {
    width: '100%',
    marginBottom: 20,
  },
  input: {
    borderWidth: 1,
    borderRadius: 15,
    padding: 18,
    fontSize: 18,
    textAlign: 'center',
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  button: {
    width: '100%',
    padding: 18,
    borderRadius: 15,
    alignItems: 'center',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
  buttonText: {
    color: '#000',
    fontWeight: '900',
    fontSize: 16,
  },
  footer: {
    marginTop: 50,
    fontSize: 10,
    letterSpacing: 2,
  }
});
