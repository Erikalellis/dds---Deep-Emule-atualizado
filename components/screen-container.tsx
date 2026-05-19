import React, { useState } from 'react';
import { ScrollView, RefreshControl, ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { StyledView as View, StyledText as Text } from './styled';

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
  className?: string;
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
  className,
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

  const baseStyle: ViewStyle = {
    flex: 1,
    backgroundColor: '#000000'
  };

  const containerContent = (
    <View style={[baseStyle, style]} className={className}>
      {(title || subtitle) && (
        <View style={{ padding: 16 }}>
          {title && <Text style={{ fontSize: 24, fontWeight: 'bold', color: '#FFFFFF' }}>{title}</Text>}
          {subtitle && <Text style={{ fontSize: 14, color: '#AAAAAA' }}>{subtitle}</Text>}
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
                  tintColor="#FFD700"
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
        style={{ flex: 1, backgroundColor: '#000000' }}
        refreshControl={
          refreshable ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor="#FFD700"
            />
          ) : undefined
        }
      >
        {containerContent}
      </ScrollView>
    );
  }

  return <View style={{ flex: 1, backgroundColor: '#000000' }} className={className}>{containerContent}</View>;
};
