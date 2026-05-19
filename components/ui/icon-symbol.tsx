/**
 * Deep Emule 2026 - Sistema de Ícones (Versão Safe/No-Crash)
 * @description Fallback para evitar crash quando fontes nativas não carregam
 */

import React, { memo, useMemo } from 'react';
import {
  View,
  Text,
  type ViewStyle,
  type TextStyle,
  Animated,
} from 'react-native';
import { TouchableOpacity } from 'react-native-gesture-handler';

// Mocks para evitar erros de tipagem em outros arquivos
const MaterialIcons = { name: '' };
const Ionicons = { name: '' };
const FontAwesome6 = { name: '' };
const Feather = { name: '' };
const AntDesign = { name: '' };

export type IconFamily = 'material' | 'ionicons' | 'fontawesome6' | 'feather' | 'antdesign';
export type IconName = string;

export interface IconSymbolProps {
  name: IconName;
  size?: number;
  color?: string;
  style?: ViewStyle | TextStyle;
  family?: IconFamily;
  pressable?: boolean;
  onPress?: () => void;
  animateOnPress?: boolean;
  opacity?: number;
  rotation?: number;
  active?: boolean;
  activeColor?: string;
  hitSlop?: number;
  accessibilityLabel?: string;
}

const IconSymbolComponent: React.FC<IconSymbolProps> = ({
  name,
  size = 24,
  color = '#FFFFFF',
  style,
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
  const scaleAnim = React.useRef(new Animated.Value(1)).current;
  const finalColor = active ? activeColor : color;

  const handlePressIn = () => {
    if (animateOnPress && pressable) {
      Animated.spring(scaleAnim, { toValue: 0.85, useNativeDriver: true, speed: 50, bounciness: 4 }).start();
    }
  };

  const handlePressOut = () => {
    if (animateOnPress && pressable) {
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, speed: 50, bounciness: 4 }).start();
    }
  };

  const iconContent = (
    <Animated.View
      style={[
        {
          opacity,
          width: size,
          height: size,
          backgroundColor: finalColor + '33', // 20% opacity background
          borderRadius: size / 4,
          justifyContent: 'center',
          alignItems: 'center',
          borderWidth: 1,
          borderColor: finalColor,
          transform: [{ scale: animateOnPress && pressable ? scaleAnim : 1 }, { rotate: rotation + 'deg' }],
        },
        style as any
      ]}
    >
      <Text style={{ color: finalColor, fontSize: size / 2.5, fontWeight: 'bold' }}>
        {name.substring(0, 1).toUpperCase()}
      </Text>
    </Animated.View>
  );

  if (pressable) {
    return (
      <TouchableOpacity
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={0.7}
        hitSlop={{ top: hitSlop, bottom: hitSlop, left: hitSlop, right: hitSlop }}
        accessibilityLabel={accessibilityLabel || `Icon ${name}`}
      >
        {iconContent}
      </TouchableOpacity>
    );
  }

  return iconContent;
};

export const IconSymbol = memo(IconSymbolComponent);

// Presets (Exportar versões que não crasham)
export const GamepadIcon = (props: any) => <IconSymbol {...props} name="G" />;
export const SettingsIcon = (props: any) => <IconSymbol {...props} name="S" />;
export const SearchIcon = (props: any) => <IconSymbol {...props} name="Q" />;
export const HomeIcon = (props: any) => <IconSymbol {...props} name="H" />;
export const LibraryIcon = (props: any) => <IconSymbol {...props} name="L" />;
export const FavoriteIcon = (props: any) => <IconSymbol {...props} name={props.filled ? "F" : "f"} />;
export const PlayIcon = (props: any) => <IconSymbol {...props} name="P" />;
export const PauseIcon = (props: any) => <IconSymbol {...props} name="||" />;
export const SaveIcon = (props: any) => <IconSymbol {...props} name="V" />;
export const LoadIcon = (props: any) => <IconSymbol {...props} name="O" />;
export const MenuIcon = (props: any) => <IconSymbol {...props} name="M" />;
export const ArrowBackIcon = (props: any) => <IconSymbol {...props} name="<" />;
export const ArrowForwardIcon = (props: any) => <IconSymbol {...props} name=">" />;
export const CloseIcon = (props: any) => <IconSymbol {...props} name="X" />;
export const CheckIcon = (props: any) => <IconSymbol {...props} name="OK" />;
export const InfoIcon = (props: any) => <IconSymbol {...props} name="i" />;
export const WarningIcon = (props: any) => <IconSymbol {...props} name="!" />;
export const ErrorIcon = (props: any) => <IconSymbol {...props} name="E" />;
export const SuccessIcon = (props: any) => <IconSymbol {...props} name="S" />;
export const DownloadIcon = (props: any) => <IconSymbol {...props} name="D" />;
export const UploadIcon = (props: any) => <IconSymbol {...props} name="U" />;
export const DeleteIcon = (props: any) => <IconSymbol {...props} name="Del" />;
export const EditIcon = (props: any) => <IconSymbol {...props} name="Ed" />;
export const AddIcon = (props: any) => <IconSymbol {...props} name="+" />;
export const RemoveIcon = (props: any) => <IconSymbol {...props} name="-" />;
export const RefreshIcon = (props: any) => <IconSymbol {...props} name="R" />;
export const NESIcon = (props: any) => <IconSymbol {...props} name="N" />;
export const SNESIcon = (props: any) => <IconSymbol {...props} name="S" />;
export const N64Icon = (props: any) => <IconSymbol {...props} name="64" />;
export const PS1Icon = (props: any) => <IconSymbol {...props} name="P1" />;
export const MegaDriveIcon = (props: any) => <IconSymbol {...props} name="M" />;
export const GameBoyIcon = (props: any) => <IconSymbol {...props} name="GB" />;

export const AnimatedIcon = (props: any) => <IconSymbol {...props} />;
export const IconButton = (props: any) => (
    <TouchableOpacity onPress={props.onPress} style={{ padding: 10 }}>
        <IconSymbol {...props} />
    </TouchableOpacity>
);

export default IconSymbol;
