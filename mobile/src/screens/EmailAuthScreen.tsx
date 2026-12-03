import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Button, HelperText, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { KeyboardScreen } from '@/components/KeyboardScreen';
import { PasswordInput } from '@/components/PasswordInput';
import { localizeServerError, useT } from '@/i18n';
import { RootStackParamList } from '@/navigation/types';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/stores/authStore';

type Props = NativeStackScreenProps<RootStackParamList, 'EmailAuth'>;

export const MIN_PASSWORD_LENGTH = 8;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function EmailAuthScreen({ navigation }: Props) {
  const t = useT();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setSession = useAuthStore((state) => state.setSession);
  const registering = mode === 'register';

  const handleSubmit = async () => {
    setError(null);
    if (!email.trim() || !password.trim() || (registering && !displayName.trim())) {
      setError(t('auth.fillAll'));
      return;
    }
    if (registering && !EMAIL_PATTERN.test(email.trim())) {
      setError(t('auth.invalidEmail'));
      return;
    }
    if (registering && password.length < MIN_PASSWORD_LENGTH) {
      setError(t('auth.passwordShort'));
      return;
    }
    setLoading(true);
    try {
      const session = registering
        ? await authService.registerWithEmail(email.trim(), password, displayName.trim())
        : await authService.loginWithEmail(email.trim(), password);
      await setSession(session);
    } catch (e: any) {
      const message = e?.response?.data?.message;
      setError(message ? localizeServerError(message) : t(registering ? 'auth.registerFailed' : 'auth.failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardScreen contentContainerStyle={styles.container}>
      <SegmentedButtons
        value={mode}
        onValueChange={(value) => {
          setMode(value as 'login' | 'register');
          setError(null);
        }}
        style={styles.segmented}
        buttons={[
          { value: 'login', label: t('auth.login') },
          { value: 'register', label: t('auth.register') },
        ]}
      />
      {registering && (
        <TextInput
          mode="outlined"
          label={t('auth.name')}
          value={displayName}
          onChangeText={setDisplayName}
          autoComplete="nickname"
          textContentType="nickname"
          style={styles.field}
        />
      )}
      <TextInput
        mode="outlined"
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        keyboardType="email-address"
        style={styles.field}
      />
      <PasswordInput
        label={t('auth.password')}
        value={password}
        onChangeText={setPassword}
        newPassword={registering}
        onSubmitEditing={handleSubmit}
      />
      {registering ? (
        <HelperText type={error ? 'error' : 'info'} visible>
          {error ?? t('auth.passwordHint')}
        </HelperText>
      ) : (
        <HelperText type="error" visible={!!error}>
          {error}
        </HelperText>
      )}
      <Button mode="contained" loading={loading} disabled={loading} onPress={handleSubmit}>
        {registering ? t('auth.registerAction') : t('auth.loginAction')}
      </Button>
      {!registering && (
        <Button
          mode="text"
          style={styles.forgot}
          onPress={() => navigation.navigate('ForgotPassword', { email: email.trim() })}
        >
          {t('auth.forgot')}
        </Button>
      )}
      <Text style={styles.note}>{t('auth.note')}</Text>
    </KeyboardScreen>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, justifyContent: 'center' },
  segmented: { marginBottom: 24 },
  field: { marginBottom: 12 },
  forgot: { marginTop: 8 },
  note: { marginTop: 24, textAlign: 'center', opacity: 0.6 },
});
