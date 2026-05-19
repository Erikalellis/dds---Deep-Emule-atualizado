import React from 'react';
import { View, Text } from 'react-native';

const MockIcon = ({ name, size = 24, color = 'red', style }) => (
  <View style={[{ width: size, height: size, backgroundColor: color + '33', justifyContent: 'center', alignItems: 'center' }, style]}>
    <Text style={{ color, fontSize: size / 2 }}>{name ? String(name)[0].toUpperCase() : '?'}</Text>
  </View>
);

const Icon = (props) => <MockIcon {...props} />;
Icon.Button = (props) => <MockIcon {...props} />;
Icon.getImageSource = () => Promise.resolve({ uri: '' });
Icon.getImageSourceSync = () => ({ uri: '' });
Icon.loadFont = () => Promise.resolve();
Icon.hasIcon = () => true;

// Mock para createIconSet que é usado internamente por muitos ícones
export const createIconSet = () => Icon;
export const createIconSetFromFontello = () => Icon;
export const createIconSetFromIcoMoon = () => Icon;

// Exportações comuns de famílias de ícones
export const AntDesign = Icon;
export const Entypo = Icon;
export const EvilIcons = Icon;
export const Feather = Icon;
export const FontAwesome = Icon;
export const FontAwesome5 = Icon;
export const FontAwesome6 = Icon;
export const Fontisto = Icon;
export const Foundation = Icon;
export const Ionicons = Icon;
export const MaterialCommunityIcons = Icon;
export const MaterialIcons = Icon;
export const Octicons = Icon;
export const SimpleLineIcons = Icon;
export const Zocial = Icon;

export default Icon;
