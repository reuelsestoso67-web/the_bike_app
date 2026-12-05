import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import { useKeyboardState } from 'react-native-keyboard-controller';

import { colors } from '../constants/theme';

// Ends the screen exactly where the keyboard begins, using the keyboard's own
// height. No position measuring, which proved unreliable under headers.
// Only for screens that reach the bottom of the display (not above a tab bar).
export function KeyboardSpace({ children }: PropsWithChildren) {
  const height = useKeyboardState((k) => (k.isVisible ? k.height : 0));

  return <View style={[styles.fill, { paddingBottom: height }]}>{children}</View>;
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
});
