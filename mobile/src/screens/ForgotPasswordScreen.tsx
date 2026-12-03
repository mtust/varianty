import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Button, HelperText, Text, TextInput } from 'react-native-paper';

import { KeyboardScreen } from '@/components/KeyboardScreen';
import { PasswordInput } from '@/components/PasswordInput';
import { localizeServerError, useLanguageStore, useT } from '@/i18n';
import { RootStackParamList } from '@/navigation/types';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/stores/authStore';
import { MIN_PASSWORD_LENGTH } from '@/screens/EmailAuthScreen';

type Props = NativeStackScreenProps<RootStackParamList, 'ForgotPassword'>;

/** Step 1: email -> code is sent. Step 2: code + new password -> signed in. */
export function ForgotPasswordScreen({ route }: Props) {
  const t = useT();
  const language = useLanguageStore((state) => state.language);
  const setSession = useAuthStore((state) => state.setSession);
  const [email, setEmail] = useState(route.params?.email ?? '');
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const serverMessage = (e: any, fallback: Parameters<typeof t>[0]) => {
    const message = e?.response?.data?.message;
    return message ? localizeServerError(message) : t(fallback);
  };

  const sendCode = async () => {
    setError(null);
    if (!email.trim()) {
      setError(t('auth.invalidEmail'));
      return;
    }
    setLoading(true);
    try {
      await authService.requestPasswordReset(email.trim(), language);
      setCodeSent(true);
    } catch (e: any) {
      setError(serverMessage(e, 'reset.sendFailed'));
    } finally {
      setLoading(false);
    }
  };

  const save = async () => {
    setError(null);
    if (!code.trim()) {
      setError(t('reset.codeRequired'));
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(t('auth.passwordShort'));
      return;
    }
    setLoading(true);
    try {
      const session = await authService.resetPassword(email.trim(), code.trim(), password);
      // Signing in swaps the navigator to Home.
      await setSession(session);
    } catch (e: any) {
      setError(serverMessage(e, 'reset.failed'));
      setLoading(false);
    }
  };

  return (
    <KeyboardScreen contentContainerStyle={styles.container}>
      {!codeSent ? (
        <>
          <Text style={styles.intro}>{t('reset.intro')}</Text>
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
            onSubmitEditing={sendCode}
          />
          <HelperText type="error" visible={!!error}>
            {error}
          </HelperText>
          <Button mode="contained" loading={loading} disabled={loading} onPress={sendCode}>
            {t('reset.send')}
          </Button>
        </>
      ) : (
        <>
          <Text style={styles.intro}>{t('reset.sent', { email: email.trim() })}</Text>
          <TextInput
            mode="outlined"
            label={t('reset.code')}
            value={code}
            onChangeText={(text) => setCode(text.replace(/\D/g, '').slice(0, 6))}
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            style={styles.field}
          />
          <PasswordInput label={t('reset.newPassword')} value={password} onChangeText={setPassword} newPassword onSubmitEditing={save} />
          <HelperText type={error ? 'error' : 'info'} visible>
            {error ?? t('auth.passwordHint')}
          </HelperText>
          <Button mode="contained" loading={loading} disabled={loading} onPress={save}>
            {t('reset.save')}
          </Button>
          <Button mode="text" style={styles.resend} disabled={loading} onPress={sendCode}>
            {t('reset.resend')}
          </Button>
        </>
      )}
    </KeyboardScreen>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, justifyContent: 'center' },
  intro: { marginBottom: 16, textAlign: 'center' },
  field: { marginBottom: 12 },
  resend: { marginTop: 8 },
});
