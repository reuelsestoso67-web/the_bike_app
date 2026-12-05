import { Modal, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, space } from '../constants/theme';
import { MAX_POINTS, type Point } from '../lib/geo';
import { Button } from './Button';
import { RouteMap } from './RouteMap';

type Props = {
  visible: boolean;
  route: Point[];
  onChange: (route: Point[]) => void;
  onClose: () => void;
};

// No text inputs here, so there is no keyboard to avoid.
export function RoutePicker({ visible, route, onChange, onClose }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <Text style={styles.help}>
          Tap the start, then points along the way. The last tap is the finish. Lines are straight
          and do not follow roads.
        </Text>
        {visible && (
          <RouteMap
            style={styles.map}
            route={route}
            onPress={(p) => route.length < MAX_POINTS && onChange([...route, p])}
          />
        )}
        <View style={styles.actions}>
          <Text style={styles.count}>{route.length} points</Text>
          <Button
            variant="link"
            title="Undo"
            disabled={!route.length}
            onPress={() => onChange(route.slice(0, -1))}
          />
          <Button
            variant="link"
            title="Clear"
            disabled={!route.length}
            onPress={() => onChange([])}
          />
          <Button title="Done" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  help: { padding: space.md, color: colors.text, fontSize: 15 },
  map: { flex: 1 },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: space.sm,
    padding: space.sm,
  },
  count: { flex: 1, color: colors.muted },
});
