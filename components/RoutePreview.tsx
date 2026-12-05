import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Polyline } from 'react-native-svg';

import { colors } from '../constants/theme';
import type { Point } from '../lib/geo';
import { MapPin } from './icons';

const SIZE = 96;
const PAD = 12;

// The route's shape, drawn from its points. Far lighter than a live map per card.
export function RoutePreview({ route }: { route: Point[] }) {
  const lats = route.map((p) => p[0]);
  const lngs = route.map((p) => p[1]);
  const cos = Math.cos(((lats[0] ?? 0) * Math.PI) / 180);
  const height = Math.max(...lats) - Math.min(...lats);
  const width = (Math.max(...lngs) - Math.min(...lngs)) * cos;
  const scale = (SIZE - PAD * 2) / Math.max(height, width, 1e-6);
  const xy = ([lat, lng]: Point) => [
    (SIZE - width * scale) / 2 + (lng - Math.min(...lngs)) * cos * scale,
    (SIZE - height * scale) / 2 + (Math.max(...lats) - lat) * scale,
  ];
  const points = route.length > 1 ? route.map(xy) : [];

  return (
    <View style={styles.box} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={SIZE} height={SIZE}>
        <Path d="M0 30 L96 18 M0 70 L96 82 M28 0 L40 96 M70 0 L62 96" stroke={colors.card} strokeWidth={3} />
        {points.length > 0 && (
          <>
            <Polyline
              points={points.map((p) => p.join(',')).join(' ')}
              fill="none"
              stroke={colors.gps}
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {[points[0], points[points.length - 1]].map(([x, y], i) => (
              <Circle key={i} cx={x} cy={y} r={5} fill={colors.card} stroke={colors.gps} strokeWidth={3} />
            ))}
          </>
        )}
      </Svg>
      {points.length === 0 && (
        <View style={[StyleSheet.absoluteFill, styles.pin]}>
          <MapPin size={32} color={colors.primary} weight="fill" />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: SIZE, height: SIZE, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.surface },
  pin: { alignItems: 'center', justifyContent: 'center' },
});
