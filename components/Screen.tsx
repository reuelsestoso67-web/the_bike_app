import type { PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, space } from '../constants/theme';

// Base for every screen with content or inputs. The whole screen shrinks to the
// space above the keyboard, so the form moves up as one and the rest scrolls.
// `top` starts content at the top instead of centering it.
export function Screen({ children, top }: PropsWithChildren<{ top?: boolean }>) {
  const insets = useSafeAreaInsets();

  return (
    // automaticOffset accounts for the navigation header.
    <KeyboardAvoidingView style={styles.screen} behavior="padding" automaticOffset>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          top && styles.top,
          {
            paddingBottom: space.md + insets.bottom,
            paddingLeft: space.lg + insets.left,
            paddingRight: space.lg + insets.right,
          },
        ]}
        keyboardShouldPersistTaps="handled">
        <View style={styles.column}>{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, justifyContent: 'center', paddingTop: space.md },
  top: { justifyContent: 'flex-start' },
  column: { width: '100%', maxWidth: 480, alignSelf: 'center', gap: 12 },
});
