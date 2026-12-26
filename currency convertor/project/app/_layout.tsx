import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import 'react-native-reanimated';

import { CurrencyProvider, useCurrencyContext } from '@/hooks/useCurrencyContext';

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { palette } = useCurrencyContext();
  const { width, height } = useWindowDimensions();
  const showAppShell = Platform.OS === 'web' && width >= 560 && height >= 560;

  return (
    <ThemeProvider value={palette.isDark ? DarkTheme : DefaultTheme}>
      <View
        style={[
          styles.outerShell,
          {
            backgroundColor: showAppShell
              ? palette.isDark
                ? '#04070F'
                : '#E2E8F0'
              : palette.background,
          },
        ]}
      >
        <View
          style={[
            styles.appContainer,
            showAppShell && [
              styles.appFrame,
              {
                width: Math.min(440, width - 32),
                height: Math.min(820, height - 24),
                backgroundColor: palette.background,
                borderColor: palette.border,
              },
            ],
          ]}
        >
          <Stack>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="+not-found" />
          </Stack>
        </View>
      </View>
      <StatusBar style={palette.isDark ? 'light' : 'dark'} />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return (
    <CurrencyProvider>
      <RootNavigator />
    </CurrencyProvider>
  );
}

const styles = StyleSheet.create({
  outerShell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appContainer: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  appFrame: {
    flex: undefined,
    borderRadius: 30,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.35,
    shadowRadius: 36,
    elevation: 16,
  },
});
