import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, space } from '../constants/theme';

// Base for every screen: scrolls on small phones, keeps the focused field above
// the keyboard, respects system bars and stays narrow on wide screens.
// `top` starts content at the top instead of centering it.
export function Screen({ children, top }: PropsWithChildren<{ top?: boolean }>) {
  const insets = useSafeAreaInsets();

  return (
    <KeyboardAwareScrollView
      style={styles.scroll}
      contentContainerStyle={[
        styles.content,
        top && styles.top,
        {
          paddingBottom: space.lg + insets.bottom,
          paddingLeft: space.lg + insets.left,
          paddingRight: space.lg + insets.right,
        },
      ]}
      // Room below the focused field so the submit button stays reachable.
      bottomOffset={96}
      keyboardShouldPersistTaps="handled">
      <View style={styles.column}>{children}</View>
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, justifyContent: 'center', paddingTop: space.lg },
  top: { justifyContent: 'flex-start' },
  column: { width: '100%', maxWidth: 480, alignSelf: 'center', gap: space.md },
});
