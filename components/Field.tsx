import { type ComponentRef, type Ref, useContext, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, type TextInputProps, View } from 'react-native';

import { colors, space, TOUCH } from '../constants/theme';
import { RevealFocusedContext } from './Screen';

type Props = TextInputProps & { label: string; password?: boolean; ref?: Ref<InputRef> };

export type InputRef = ComponentRef<typeof TextInput>;

// Visible label (placeholders vanish while typing) and a show/hide for passwords.
export function Field({ label, password, ...props }: Props) {
  const [visible, setVisible] = useState(false);
  const reveal = useContext(RevealFocusedContext);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.box}>
        <TextInput
          style={styles.input}
          accessibilityLabel={label}
          placeholderTextColor={colors.muted}
          secureTextEntry={password && !visible}
          autoCapitalize={password ? 'none' : undefined}
          autoCorrect={password ? false : undefined}
          {...props}
          onFocus={(e) => {
            reveal();
            props.onFocus?.(e);
          }}
        />
        {password && (
          <Pressable
            style={styles.toggle}
            onPress={() => setVisible(!visible)}
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Hide password' : 'Show password'}>
            <Text style={styles.toggleText}>{visible ? 'Hide' : 'Show'}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 4 },
  label: { color: colors.text, fontSize: 14, fontWeight: '600' },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
  },
  input: {
    flex: 1,
    minHeight: TOUCH,
    paddingHorizontal: space.md,
    fontSize: 16,
    color: colors.text,
  },
  toggle: { minHeight: TOUCH, minWidth: TOUCH, justifyContent: 'center', paddingHorizontal: 12 },
  toggleText: { color: colors.primary, fontWeight: '600' },
});
