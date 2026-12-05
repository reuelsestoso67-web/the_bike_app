import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { colors, space, TOUCH } from '../constants/theme';

type Props = {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'link';
};

export function Button({ title, onPress, loading, disabled, variant = 'primary' }: Props) {
  const link = variant === 'link';
  const inactive = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      style={({ pressed }) => [
        styles.base,
        !link && styles.primary,
        (pressed || inactive) && styles.dimmed,
      ]}>
      {loading ? (
        <ActivityIndicator color={link ? colors.primary : colors.onPrimary} />
      ) : (
        <Text style={[styles.text, link && styles.linkText]}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: TOUCH,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  primary: { backgroundColor: colors.primary },
  dimmed: { opacity: 0.6 },
  text: { color: colors.onPrimary, fontSize: 16, fontWeight: '600', textAlign: 'center' },
  linkText: { color: colors.primary },
});
