/**
 * Deep Emule 2026 - Sistema de Ícones Premium
 * @module icon-symbol
 * @description Componente unificado de ícones com suporte a múltiplas fontes e animações
 * @version 3.0.0
 * 
 * Deep Darkness Studios - Erika Lellis
 * "Where shadows become games"
 */

import React, { memo, useMemo, type ComponentProps } from 'react';
import {
  View,
  StyleSheet,
  type ViewStyle,
  type TextStyle,
  Animated,
  Platform,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import Ionicons from 'react-native-vector-icons/Ionicons';
import FontAwesome6 from 'react-native-vector-icons/FontAwesome6';
import Feather from 'react-native-vector-icons/Feather';
import AntDesign from 'react-native-vector-icons/AntDesign';
import { TouchableOpacity } from 'react-native-gesture-handler';

// ==================== TIPOS ====================

export type IconFamily = 'material' | 'ionicons' | 'fontawesome6' | 'feather' | 'antdesign';

export type IconName = 
  | ComponentProps<typeof MaterialIcons>['name']
  | ComponentProps<typeof Ionicons>['name']
  | ComponentProps<typeof FontAwesome6>['name']
  | ComponentProps<typeof Feather>['name']
  | ComponentProps<typeof AntDesign>['name'];

export interface IconSymbolProps {
  /** Nome do ícone */
  name: IconName;
  /** Tamanho do ícone em pixels */
  size?: number;
  /** Cor do ícone */
  color?: string;
  /** Estilo adicional */
  style?: ViewStyle | TextStyle;
  /** Família do ícone (padrão: material) */
  family?: IconFamily;
  /** Se o ícone pode ser pressionado */
  pressable?: boolean;
  /** Função chamada ao pressionar */
  onPress?: () => void;
  /** Animação ao pressionar (escala) */
  animateOnPress?: boolean;
  /** Opacidade do ícone */
  opacity?: number;
  /** Rotação em graus */
  rotation?: number;
  /** Se o ícone está ativo/selecionado */
  active?: boolean;
  /** Cor quando ativo */
  activeColor?: string;
  /** Tamanho do toque (padding extra) */
  hitSlop?: number;
  /** Acessibilidade */
  accessibilityLabel?: string;
}

// ==================== MAPEAMENTO DE ÍCONES ====================

const iconFamilyMap: Record<IconFamily, typeof MaterialIcons> = {
  material: MaterialIcons,
  ionicons: Ionicons as any,
  fontawesome6: FontAwesome6 as any,
  feather: Feather as any,
  antdesign: AntDesign as any,
};

// ==================== COMPONENTE PRINCIPAL ====================

const IconSymbolComponent: React.FC<IconSymbolProps> = ({
  name,
  size = 24,
  color = '#FFFFFF',
  style,
  family = 'material',
  pressable = false,
  onPress,
  animateOnPress = true,
  opacity = 1,
  rotation = 0,
  active = false,
  activeColor = '#00F0FF',
  hitSlop = 8,
  accessibilityLabel,
}) => {
  // Animações
  const scaleAnim = React.useRef(new Animated.Value(1)).current;
  const rotationAnim = React.useRef(new Animated.Value(rotation)).current;

  // Cor final (ativa ou padrão)
  const finalColor = active ? activeColor : color;

  // Rotação em radianos
  const spin = rotationAnim.interpolate({
    inputRange: [-360, 0, 360],
    outputRange: ['-360deg', '0deg', '360deg'],
  });

  // Animação de pressão
  const handlePressIn = () => {
    if (animateOnPress && pressable) {
      Animated.spring(scaleAnim, {
        toValue: 0.85,
        useNativeDriver: true,
        speed: 50,
        bounciness: 4,
      }).start();
    }
  };

  const handlePressOut = () => {
    if (animateOnPress && pressable) {
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        speed: 50,
        bounciness: 4,
      }).start();
    }
  };

  // Selecionar o componente de ícone correto
  const IconComponent = iconFamilyMap[family];

  // Estilos combinados
  const iconStyle = useMemo(() => {
    const baseStyle: any = [style];
    
    if (rotation !== 0) {
      baseStyle.push({ transform: [{ rotate: spin }] });
    }
    
    if (animateOnPress && pressable) {
      baseStyle.push({ transform: [{ scale: scaleAnim }] });
    }
    
    return baseStyle;
  }, [style, rotation, spin, animateOnPress, pressable, scaleAnim]);

  // Conteúdo do ícone
  const iconContent = (
    <Animated.View
      style={[
        {
          opacity,
          transform: iconStyle.reduce((acc, curr) => {
            if (curr?.transform) return [...acc, ...curr.transform];
            return acc;
          }, []),
        },
      ]}
    >
      <IconComponent
        name={name as any}
        size={size}
        color={finalColor}
        style={style}
      />
    </Animated.View>
  );

  // Se for pressionável, envolve em TouchableOpacity
  if (pressable) {
    return (
      <TouchableOpacity
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={0.7}
        hitSlop={{ top: hitSlop, bottom: hitSlop, left: hitSlop, right: hitSlop }}
        accessibilityLabel={accessibilityLabel || `Ícone ${name}`}
        accessibilityRole="imagebutton"
      >
        {iconContent}
      </TouchableOpacity>
    );
  }

  return iconContent;
};

// ==================== ÍCONES PRÉ-DEFINIDOS PARA EMULAÇÃO ====================

interface PresetIconProps extends Omit<IconSymbolProps, 'name' | 'family'> {
  size?: number;
  color?: string;
}

export const GamepadIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="sports-esports" family="material" />
);

export const SettingsIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="settings" family="material" />
);

export const SearchIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="search" family="material" />
);

export const HomeIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="home" family="material" />
);

export const LibraryIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="library-books" family="material" />
);

export const FavoriteIcon: React.FC<PresetIconProps & { filled?: boolean }> = ({ 
  filled, 
  ...props 
}) => (
  <IconSymbol 
    {...props} 
    name={filled ? 'favorite' : 'favorite-border'} 
    family="material" 
  />
);

export const PlayIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="play-circle" family="material" />
);

export const PauseIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="pause-circle" family="material" />
);

export const SaveIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="save" family="material" />
);

export const LoadIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="folder-open" family="material" />
);

export const MenuIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="menu" family="material" />
);

export const ArrowBackIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="arrow-back" family="material" />
);

export const ArrowForwardIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="arrow-forward" family="material" />
);

export const CloseIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="close" family="material" />
);

export const CheckIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="check" family="material" />
);

export const InfoIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="info" family="material" />
);

export const WarningIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="warning" family="material" />
);

export const ErrorIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="error" family="material" />
);

export const SuccessIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="check-circle" family="material" />
);

export const DownloadIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="download" family="material" />
);

export const UploadIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="upload" family="material" />
);

export const DeleteIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="delete" family="material" />
);

export const EditIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="edit" family="material" />
);

export const AddIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="add" family="material" />
);

export const RemoveIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="remove" family="material" />
);

export const RefreshIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="refresh" family="material" />
);

// ==================== ÍCONES POR CONSOLE ====================

export const NESIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="videogame-asset" family="material" />
);

export const SNESIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="controller-classic" family="material" />
);

export const N64Icon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="gaming" family="ionicons" />
);

export const PS1Icon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="playstation" family="fontawesome6" />
);

export const MegaDriveIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="gamepad" family="material" />
);

export const GameBoyIcon: React.FC<PresetIconProps> = (props) => (
  <IconSymbol {...props} name="gamepad" family="material" />
);

// ==================== ÍCONES CUSTOMIZADOS ====================

interface AnimatedIconProps extends IconSymbolProps {
  animated?: boolean;
  pulse?: boolean;
  spin?: boolean;
}

export const AnimatedIcon: React.FC<AnimatedIconProps> = ({
  animated = false,
  pulse = false,
  spin = false,
  ...props
}) => {
  const pulseAnim = React.useRef(new Animated.Value(1)).current;
  const spinAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    if (pulse) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }

    if (spin) {
      Animated.loop(
        Animated.timing(spinAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        })
      ).start();
    }
  }, [pulse, spin]);

  const spinValue = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Animated.View
      style={{
        transform: [
          { scale: pulse ? pulseAnim : 1 },
          { rotate: spin ? spinValue : '0deg' },
        ],
      }}
    >
      <IconSymbol {...props} />
    </Animated.View>
  );
};

// ==================== BOTÃO COM ÍCONE ====================

interface IconButtonProps extends IconSymbolProps {
  onPress: () => void;
  backgroundColor?: string;
  size?: number;
  iconSize?: number;
  disabled?: boolean;
}

export const IconButton: React.FC<IconButtonProps> = ({
  onPress,
  backgroundColor = 'transparent',
  size = 48,
  iconSize = 24,
  disabled = false,
  ...iconProps
}) => {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
      style={[
        styles.iconButton,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor,
          opacity: disabled ? 0.5 : 1,
        },
      ]}
    >
      <IconSymbol {...iconProps} size={iconSize} />
    </TouchableOpacity>
  );
};

// ==================== ESTILOS ====================

const styles = StyleSheet.create({
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

// ==================== EXPORTAÇÃO ====================

// Componente principal memoizado para evitar re-renderizações
export const IconSymbol = memo(IconSymbolComponent);

export default IconSymbol;