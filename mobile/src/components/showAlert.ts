import { Alert, AlertButton, AlertOptions, Platform } from 'react-native';

/**
 * Alert.alert that also works in the browser. react-native-web's Alert is a no-op, so on web
 * the dialog falls back to window.confirm (cancel + one action) or window.alert (single button).
 */
export function showAlert(title: string, message?: string, buttons?: AlertButton[], options?: AlertOptions) {
  if (Platform.OS !== 'web') {
    Alert.alert(title, message, buttons, options);
    return;
  }
  const text = [title, message].filter(Boolean).join('\n\n');
  const cancel = buttons?.find((button) => button.style === 'cancel');
  const action = buttons?.find((button) => button.style !== 'cancel');
  if (cancel && action) {
    if (window.confirm(text)) {
      action.onPress?.();
    } else {
      cancel.onPress?.();
    }
    return;
  }
  window.alert(text);
  (action ?? cancel)?.onPress?.();
}
