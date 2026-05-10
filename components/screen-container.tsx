import React, { useState } from 'react';
import { View, Text, ScrollView, RefreshControl, ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

interface ScreenContainerProps {
  children: React.ReactNode;
  scrollable?: boolean;
  backgroundGradient?: string[];
  title?: string;
  subtitle?: string;
  showBackButton?: boolean;
  onBack?: () => void;
  headerRight?: React.ReactNode;
  refreshable?: boolean;
  onRefresh?: () => Promise<void>;
  headerTransparent?: boolean;
  hideHeaderOnScroll?: boolean;
  style?: ViewStyle;
}

export const ScreenContainer: React.FC<ScreenContainerProps> = ({
  children,
  scrollable = false,
  backgroundGradient,
  title,
  subtitle,
  showBackButton = false,
  onBack,
  headerRight,
  refreshable = false,
  onRefresh,
  headerTransparent = false,
  hideHeaderOnScroll = false,
  style,
}) => {
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    if (onRefresh) {
      setRefreshing(true);
      try {
        await onRefresh();
      } finally {
        setRefreshing(false);
      }
    }
  };

  const containerContent = (
    <View style={[{ flex: 1 }, style]}>
      {(title || subtitle) && (
        <View style={{ padding: 16 }}>
          {title && <Text style={{ fontSize: 24, fontWeight: 'bold' }}>{title}</Text>}
          {subtitle && <Text style={{ fontSize: 14, color: '#666' }}>{subtitle}</Text>}
        </View>
      )}
      {children}
    </View>
  );

  if (backgroundGradient && backgroundGradient.length >= 2) {
    if (scrollable) {
      return (
        <LinearGradient colors={backgroundGradient} style={{ flex: 1 }}>
          <ScrollView
            refreshControl={
              refreshable ? (
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={handleRefresh}
                />
              ) : undefined
            }
          >
            {containerContent}
          </ScrollView>
        </LinearGradient>
      );
    }
    return (
      <LinearGradient colors={backgroundGradient} style={{ flex: 1 }}>
        {containerContent}
      </LinearGradient>
    );
  }

  if (scrollable) {
    return (
      <ScrollView
        refreshControl={
          refreshable ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
            />
          ) : undefined
        }
      >
        {containerContent}
      </ScrollView>
    );
  }

  return <View style={{ flex: 1 }}>{containerContent}</View>;
};

// Example components for documentation
export const ScreenContainerExamples = () => {
  return (
    <ScreenContainer>
      <Text>Conteúdo</Text>
    </ScreenContainer>
  );
};
