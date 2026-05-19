import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  TextInput,
  ScrollView,
  FlatList,
  SafeAreaView
} from "react-native";
import LinearGradient from "react-native-linear-gradient";

/**
 * DeepEmule Elite Styling Engine - V4 Native Compatible
 *
 * CRITICAL: NativeWind v4 does not support styled() HOC in most common configurations.
 * We use standard React Native components; NativeWind will automatically transform them
 * based on the 'className' prop if the Babel/JSX runtime is correctly configured.
 */

export const StyledView = View;
export const StyledText = Text;
export const StyledTouchableOpacity = TouchableOpacity;
export const StyledImage = Image;
export const StyledActivityIndicator = ActivityIndicator;
export const StyledTextInput = TextInput;
export const StyledScrollView = ScrollView;
export const StyledFlatList = FlatList;
export const StyledSafeAreaView = SafeAreaView;
export const StyledLinearGradient = LinearGradient;

// Elite Layout Components
export const Container = ({ className, ...props }: any) => (
  <View {...props} className={`flex-1 bg-black ${className || ""}`} />
);

export const Row = ({ className, ...props }: any) => (
  <View {...props} className={`flex-row items-center ${className || ""}`} />
);

export const Card = ({ className, ...props }: any) => (
  <View {...props} className={`bg-zinc-900 rounded-lg p-4 border border-zinc-800 ${className || ""}`} />
);

export {
  StyledView as Box,
  StyledText as Typography,
};
