import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Button, HelperText, Text, TextInput } from 'react-native-paper';

import { KeyboardScreen } from '@/components/KeyboardScreen';
import { useT } from '@/i18n';
import { RootStackParamList } from '@/navigation/types';
import { roomService } from '@/services/room.service';

type Props = NativeStackScreenProps<RootStackParamList, 'JoinRoom'>;

export function JoinRoomScreen({ navigation }: Props) {
  const t = useT();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleJoin = async () => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) {
      setError(t('join.codeRequired'));
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const exists = await roomService.roomExists(normalized);
      if (!exists) {
        setError(t('join.notFound'));
        return;
      }
      navigation.navigate('Lobby', { code: normalized, isHost: false });
    } catch {
      setError(t('join.checkFailed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardScreen contentContainerStyle={styles.container}>
      <Text variant="bodyLarge" style={styles.hint}>
        {t('join.hint')}
      </Text>
      <TextInput
        mode="outlined"
        label={t('join.code')}
        value={code}
        onChangeText={setCode}
        autoCapitalize="characters"
        returnKeyType="go"
        onSubmitEditing={handleJoin}
        maxLength={6}
      />
      <HelperText type="error" visible={!!error}>
        {error}
      </HelperText>
      <Button mode="contained" loading={loading} disabled={loading} onPress={handleJoin}>
        {t('join.action')}
      </Button>
    </KeyboardScreen>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, justifyContent: 'center' },
  hint: { marginBottom: 16, opacity: 0.7 },
});
