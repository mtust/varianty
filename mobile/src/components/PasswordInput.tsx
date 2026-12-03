import { useState } from 'react';
import { StyleProp, TextStyle } from 'react-native';
import { TextInput } from 'react-native-paper';

import { useT } from '@/i18n';

/** Password field with an eye button that shows or hides what was typed. */
export function PasswordInput({
  label,
  value,
  onChangeText,
  newPassword,
  style,
  onSubmitEditing,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  /** Hints autofill/password managers to suggest a new password instead of a saved one. */
  newPassword?: boolean;
  style?: StyleProp<TextStyle>;
  onSubmitEditing?: () => void;
}) {
  const t = useT();
  const [visible, setVisible] = useState(false);
  return (
    <TextInput
      mode="outlined"
      label={label}
      value={value}
      onChangeText={onChangeText}
      secureTextEntry={!visible}
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete={newPassword ? 'new-password' : 'current-password'}
      textContentType={newPassword ? 'newPassword' : 'password'}
      onSubmitEditing={onSubmitEditing}
      style={style}
      right={
        <TextInput.Icon
          icon={visible ? 'eye-off' : 'eye'}
          onPress={() => setVisible((v) => !v)}
          accessibilityLabel={t(visible ? 'auth.hidePassword' : 'auth.showPassword')}
          forceTextInputFocus={false}
        />
      }
    />
  );
}
