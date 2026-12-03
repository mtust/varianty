import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { WebFrame } from '@/components/WebFrame';
import { useLanguageStore } from '@/i18n';
import { AppNavigator } from '@/navigation/AppNavigator';
import { startSessionRefresh } from '@/services/session.service';
import { useAuthStore } from '@/stores/authStore';
import { theme } from '@/theme/theme';

export default function App() {
  const hydrate = useAuthStore((state) => state.hydrate);
  const hydrated = useAuthStore((state) => state.hydrated);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!started) {
      setStarted(true);
      hydrate();
      useLanguageStore.getState().hydrate();
    }
  }, [started, hydrate]);

  // Once the stored session is loaded, keep registered players' tokens fresh (sliding expiry).
  useEffect(() => {
    if (hydrated) {
      return startSessionRefresh();
    }
  }, [hydrated]);

  if (!hydrated) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <PaperProvider theme={theme}>
        <WebFrame>
          <AppNavigator />
        </WebFrame>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
