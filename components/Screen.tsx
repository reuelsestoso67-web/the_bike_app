import {
  type ComponentRef,
  createContext,
  type PropsWithChildren,
  type ReactNode,
  useCallback,
  useRef,
} from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, space } from '../constants/theme';
import { KeyboardSpace } from './KeyboardSpace';

// Fields call this when focused so long forms scroll to them.
export const RevealFocusedContext = createContext(() => {});

// Room left above the focused input, enough for its label and the field before.
const ABOVE = 96;

// Base for every screen with content or inputs. The screen ends where the
// keyboard begins, and the focused field is scrolled into what remains.
// `top` starts content at the top instead of centering it.
// `footer` stays pinned at the bottom while the content scrolls.
type Props = PropsWithChildren<{ top?: boolean; footer?: ReactNode }>;

export function Screen({ children, top, footer }: Props) {
  const insets = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const column = useRef<ComponentRef<typeof View>>(null);

  const reveal = useCallback(() => {
    // Wait a moment for the keyboard and layout to settle.
    setTimeout(() => {
      const input = TextInput.State.currentlyFocusedInput();
      if (!input || !column.current) return;
      input.measureLayout(column.current, (_x, y) => {
        scroll.current?.scrollTo({ y: Math.max(y - ABOVE, 0), animated: true });
      });
    }, 100);
  }, []);

  return (
    <RevealFocusedContext.Provider value={reveal}>
      <KeyboardSpace>
        <ScrollView
          ref={scroll}
          // Fires when the keyboard opens and the visible area shrinks.
          onLayout={reveal}
          contentContainerStyle={[
            styles.content,
            top && styles.top,
            {
              paddingBottom: space.md + (footer ? 0 : insets.bottom),
              paddingLeft: space.lg + insets.left,
              paddingRight: space.lg + insets.right,
            },
          ]}
          keyboardShouldPersistTaps="handled">
          <View ref={column} style={styles.column} collapsable={false}>
            {children}
          </View>
        </ScrollView>
        {footer && (
          <View
            style={[
              styles.footer,
              {
                paddingBottom: space.md + insets.bottom,
                paddingLeft: space.lg + insets.left,
                paddingRight: space.lg + insets.right,
              },
            ]}>
            <View style={styles.column}>{footer}</View>
          </View>
        )}
      </KeyboardSpace>
    </RevealFocusedContext.Provider>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'center', paddingTop: space.md },
  top: { justifyContent: 'flex-start' },
  column: { width: '100%', maxWidth: 480, alignSelf: 'center', gap: 12 },
  footer: { paddingTop: 12, borderTopWidth: 2, borderColor: colors.line },
});
