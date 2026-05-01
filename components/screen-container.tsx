import { SafeAreaView, type Edge } from "react-native-safe-area-context";
import { StyledView as View, StyledScrollView, type ViewProps } from "@/components/styled";
import React from "react";
import { StyleSheet } from "react-native";

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1 },
});

export interface ScreenContainerProps extends ViewProps {
  edges?: Edge[];
  className?: string;
  containerClassName?: string;
  safeAreaClassName?: string;
  children?: React.ReactNode;
}

export function ScreenContainer({
  children,
  edges = ["top", "left", "right"],
  className,
  containerClassName,
  safeAreaClassName,
  style,
  ...props
}: ScreenContainerProps) {
  return (
    <View className={`flex-1 bg-background ${containerClassName || ""}`} {...props}>
      <SafeAreaView edges={edges} style={styles.safeArea}>
        <View className={`flex-1 ${className || ""}`}>{children}</View>
      </SafeAreaView>
    </View>
  );
}
