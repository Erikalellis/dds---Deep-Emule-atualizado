import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
  Linking,
  ScrollView,
  Dimensions
} from 'react-native';
import { useColors } from '@/hooks/use-colors';
import { UpdateInfo } from '@/services/updateService';


interface UpdateModalProps {
  visible: boolean;
  updateInfo: UpdateInfo | null;
  onClose: () => void;
}

const { width } = Dimensions.get('window');

/**
 * Deep Emule 2026 - Modal de Atualização Cyberpunk
 * Exibe as notas da versão e o botão de download do novo APK.
 */
export const UpdateModal: React.FC<UpdateModalProps> = ({ visible, updateInfo, onClose }) => {
  const colors = useColors();

  if (!updateInfo) return null;

  const handleUpdate = () => {
    Linking.openURL(updateInfo.apkUrl);
    if (!updateInfo.forceUpdate) onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.container, { backgroundColor: colors.background, borderColor: colors.primary }]}>
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <Text style={[styles.icon]}>🚀</Text>
            <Text style={[styles.title, { color: colors.text }]}>SISTEMA ATUALIZADO</Text>
            <Text style={[styles.version, { color: colors.primary }]}>v{updateInfo.latestVersion}</Text>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            <Text style={[styles.notesTitle, { color: colors.textMuted }]}>O QUE MUDOU:</Text>
            <Text style={[styles.notesText, { color: colors.text }]}>
              {updateInfo.releaseNotes}
            </Text>
          </ScrollView>

          <View style={styles.footer}>
            {!updateInfo.forceUpdate && (
              <TouchableOpacity
                style={[styles.button, styles.closeButton, { borderColor: colors.border }]}
                onPress={onClose}
              >
                <Text style={[styles.buttonText, { color: colors.textMuted }]}>DEPOIS</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.button, { backgroundColor: colors.primary }]}
              onPress={handleUpdate}
            >
              <Text style={styles.buttonTextPrimary}>ATUALIZAR AGORA</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  container: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 25,
    borderWidth: 1,
    padding: 24,
    maxHeight: '70%',
  },
  header: {
    alignItems: 'center',
    paddingBottom: 20,
    borderBottomWidth: 1,
    marginBottom: 20,
  },
  icon: {
    fontSize: 40,
    marginBottom: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 2,
  },
  version: {
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 5,
  },
  content: {
    marginBottom: 20,
  },
  notesTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 10,
    letterSpacing: 1,
  },
  notesText: {
    fontSize: 14,
    lineHeight: 22,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
  },
  button: {
    flex: 1,
    padding: 16,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButton: {
    borderWidth: 1,
  },
  buttonText: {
    fontWeight: 'bold',
    fontSize: 14,
  },
  buttonTextPrimary: {
    color: '#000',
    fontWeight: '900',
    fontSize: 14,
  }
});
