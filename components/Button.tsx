import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { colors, radius, space, TOUCH } from '../constants/theme';

type Props = {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'link';
};

export function Button({ title, onPress, loading, disabled, variant = 'primary' }: Props) {
  const link = variant === 'link';
  const primary = variant === 'primary';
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
        !link && styles.raised,
        primary && styles.primary,
        variant === 'secondary' && styles.secondary,
        // The solid bottom edge collapses so the button sinks under the finger.
        pressed && (link ? styles.dimmed : styles.sunk),
        inactive && styles.dimmed,
      ]}>
      {loading ? (
        <ActivityIndicator color={primary ? colors.onPrimary : colors.primary} />
      ) : (
        <Text style={[styles.text, !primary && styles.altText]}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: TOUCH,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  raised: { borderBottomWidth: 4 },
  sunk: { borderBottomWidth: 1, marginTop: 3 },
  primary: { backgroundColor: colors.primary, borderColor: colors.primaryEdge },
  secondary: { backgroundColor: colors.background, borderWidth: 2, borderColor: colors.line },
  dimmed: { opacity: 0.6 },
  text: {
    color: colors.onPrimary,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  altText: { color: colors.primary },
});
