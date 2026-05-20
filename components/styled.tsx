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
  SafeAreaView,
  StyleSheet
} from "react-native";
import LinearGradient from "react-native-linear-gradient";
import { cssInterop } from "react-native-css-interop";

// Map standard props for NativeWind compatibility
cssInterop(LinearGradient, {
  className: "style",
});

/**
 * DeepEmule Elite Styling Engine - Hybrid Mode
 * Using standard Stylesheets to guarantee rendering when NativeWind fails.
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

// Elite Layout Components with Guaranteed Styles
export const Container = ({ children, style, ...props }: any) => (
  <View style={[styles.container, style]} {...props}>
    {children}
  </View>
);

export const Row = ({ children, style, ...props }: any) => (
  <View style={[styles.row, style]} {...props}>
    {children}
  </View>
);

export const Card = ({ children, style, ...props }: any) => (
  <View style={[styles.card, style]} {...props}>
    {children}
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  card: {
    backgroundColor: '#18181b', // zinc-900
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#27272a', // zinc-800
  }
});

export {
  StyledView as Box,
  StyledText as Typography,
};
