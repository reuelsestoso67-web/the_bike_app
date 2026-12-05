import { StyleSheet, View } from 'react-native';

import { colors, space } from '../constants/theme';
import { Button } from './Button';
import { type Pose, Ollie } from './Ollie';
import { Text } from './Text';

type Props = {
  pose: Pose;
  title: string;
  text?: string;
  action?: { title: string; onPress: () => void };
};

// Ollie with a short line, for lists with nothing in them yet.
export function EmptyState({ pose, title, text, action }: Props) {
  return (
    <View style={styles.wrap} accessibilityLiveRegion="polite">
      <Ollie pose={pose} size={132} />
      <Text style={styles.title}>{title}</Text>
      {text && <Text style={styles.text}>{text}</Text>}
      {action && (
        <View style={styles.action}>
          <Button title={action.title} onPress={action.onPress} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: space.sm, paddingVertical: space.lg, paddingHorizontal: space.md },
  title: { fontSize: 18, fontWeight: '800', color: colors.text, textAlign: 'center' },
  text: { fontSize: 15, lineHeight: 22, color: colors.muted, textAlign: 'center', maxWidth: 320 },
  action: { alignSelf: 'stretch', marginTop: space.sm },
});
