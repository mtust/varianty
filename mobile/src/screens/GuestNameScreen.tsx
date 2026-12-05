import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Button, HelperText, Text, TextInput } from 'react-native-paper';

import { KeyboardScreen } from '@/components/KeyboardScreen';
import { useT } from '@/i18n';
import { RootStackParamList } from '@/navigation/types';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/stores/authStore';

type Props = NativeStackScreenProps<RootStackParamList, 'GuestName'>;

export function GuestNameScreen({}: Props) {
  const t = useT();
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setSession = useAuthStore((state) => state.setSession);

  const handleContinue = async () => {
    if (!displayName.trim()) {
      setError(t('guest.nameRequired'));
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const session = await authService.continueAsGuest(displayName.trim());
      await setSession(session);
    } catch {
      setError(t('guest.serverError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardScreen contentContainerStyle={styles.container}>
      <Text variant="bodyLarge" style={styles.hint}>
        {t('guest.hint')}
      </Text>
      <TextInput
        mode="outlined"
        label={t('guest.name')}
        value={displayName}
        onChangeText={setDisplayName}
        returnKeyType="go"
        onSubmitEditing={handleContinue}
        maxLength={40}
      />
      <HelperText type="error" visible={!!error}>
        {error}
      </HelperText>
      <Button mode="contained" loading={loading} disabled={loading} onPress={handleContinue}>
        {t('guest.continue')}
      </Button>
    </KeyboardScreen>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, justifyContent: 'center' },
  hint: { marginBottom: 16, opacity: 0.7 },
});
