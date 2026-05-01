/**
 * Wrappers de Componentes NativeWind v4
 * Permite usar className em React Native com suporte a Tailwind CSS
 */

import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  TextInput,
  FlatList,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';

// Re-export componentes diretamente com type any para permitir className
export const StyledView = View as any;
export const StyledText = Text as any;
export const StyledImage = Image as any;
export const StyledScrollView = ScrollView as any;
export const StyledTouchableOpacity = TouchableOpacity as any;
export const StyledTextInput = TextInput as any;
export const StyledFlatList = FlatList as any;
export const StyledActivityIndicator = ActivityIndicator as any;
export const StyledSafeAreaView = SafeAreaView as any;

// Re-export ViewProps para uso em ScreenContainer
export type { ViewProps } from 'react-native';

