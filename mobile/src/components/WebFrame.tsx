import { ReactNode } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';

/** Narrowest window at which the web app stops filling the screen and becomes a centred card. */
const CARD_BREAKPOINT = 640;
const CARD_MAX_WIDTH = 560;

/**
 * On wide browser windows, keeps the phone-first layout in a centred column instead of
 * stretching it edge to edge. Phones and the native apps render children unchanged.
 */
export function WebFrame({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  if (Platform.OS !== 'web' || width < CARD_BREAKPOINT) {
    return <>{children}</>;
  }
  return (
    <View style={styles.backdrop}>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 24,
    backgroundColor: '#E9E4F6',
  },
  card: {
    flex: 1,
    width: '100%',
    maxWidth: CARD_MAX_WIDTH,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#F7F5FB',
    boxShadow: '0 12px 40px rgba(84, 50, 196, 0.18)',
  },
});
