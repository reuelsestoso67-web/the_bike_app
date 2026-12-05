import { StyleSheet } from 'react-native';
import { Text } from './Text';

import { colors } from '../constants/theme';

// Form feedback, announced by screen readers. Place it next to the action.
export function Message({ text, error }: { text: string | null; error?: boolean }) {
  if (!text) return null;
  return (
    <Text
      style={[styles.text, error && styles.error]}
      accessibilityRole={error ? 'alert' : 'text'}
      accessibilityLiveRegion="polite">
      {text}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: { color: colors.text, textAlign: 'center', fontSize: 15, lineHeight: 22 },
  error: { color: colors.danger },
});
