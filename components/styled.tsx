import { styled } from "nativewind";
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
// import { BlurView } from "@react-native-community/blur";
// Mock BlurView como View simples para evitar erro de módulo ausente
const BlurView = View;
import LinearGradient from "react-native-linear-gradient";

// Componentes Básicos Estilizados
export const StyledView = styled(View);
export const StyledText = styled(Text);
export const StyledTouchableOpacity = styled(TouchableOpacity);
export const StyledImage = styled(Image);
export const StyledActivityIndicator = styled(ActivityIndicator);
export const StyledTextInput = styled(TextInput);
export const StyledScrollView = styled(ScrollView);
export const StyledFlatList = styled(FlatList);
export const StyledSafeAreaView = styled(SafeAreaView);
export const StyledBlurView = styled(BlurView);
export const StyledLinearGradient = styled(LinearGradient);

// Componentes de Layout Reutilizáveis
export const Container = styled(View, "flex-1 bg-black");
export const Row = styled(View, "flex-row items-center");
export const Center = styled(View, "items-center justify-center");
export const Card = styled(View, "bg-zinc-900 rounded-3xl p-4 border border-zinc-800");

// Divider customizado
interface DividerProps {
  vertical?: boolean;
  className?: string;
}
export const Divider = ({ vertical, className }: DividerProps) => {
  return (
    <StyledView
      className={`${vertical ? 'w-[1px] h-full' : 'h-[1px] w-full'} bg-zinc-800 ${className || ''}`}
    />
  );
};

// Aliases para facilitar uso
export {
  StyledView as Box,
  StyledText as Typography,
};
