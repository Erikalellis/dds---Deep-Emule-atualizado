import React, { Component, ErrorInfo, ReactNode } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Colors } from "@/theme/designSystem";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <View style={{ flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center', padding: 40 }}>
          <Text style={{ color: '#f00', fontWeight: 'bold', fontSize: 24, marginBottom: 20 }}>ELITE CRASH PROTECT</Text>
          <Text style={{ color: '#fff', textAlign: 'center', marginBottom: 40 }}>
            {this.state.error?.message || "Ocorreu um erro inesperado no motor de emulação."}
          </Text>
          <TouchableOpacity
            onPress={() => this.setState({ hasError: false })}
            style={{ backgroundColor: Colors.primary, paddingVertical: 15, paddingHorizontal: 30, borderRadius: 8 }}
          >
            <Text style={{ color: '#fff', fontWeight: 'bold' }}>TENTAR RECUPERAR</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return this.props.children;

  }
}
