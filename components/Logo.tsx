import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { APP_NAME } from '../constants/app';
import { colors } from '../constants/theme';
import { Text } from './Text';

// Two peaks and a lime sun, after the brand board. Swap for the final logo file.
export function LogoMark({ size = 56, color = colors.primary }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size * 0.8} viewBox="0 0 100 80" accessible={false}>
      <Circle cx="72" cy="14" r="11" fill={colors.accent} />
      <Path
        d="M4 72 L36 30 L52 50 L64 36 L96 72 H76 L64 56 L52 72 Z M24 72 L36 56 L46 72 Z"
        fill={color}
        fillRule="evenodd"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

type Props = { size?: 'large' | 'small'; light?: boolean; tagline?: string };

// Mark plus name. light is for dark backgrounds.
export function Logo({ size = 'large', light, tagline }: Props) {
  const large = size === 'large';
  const ink = light ? colors.onPrimary : colors.primary;
  return (
    <View style={styles.wrap} accessible accessibilityRole="header" accessibilityLabel={APP_NAME}>
      <LogoMark size={large ? 84 : 44} color={ink} />
      <Text style={[large ? styles.large : styles.small, { color: ink }]}>{APP_NAME}</Text>
      {tagline && (
        <Text style={[styles.tagline, { color: light ? colors.onPrimary : colors.muted }]}>
          {tagline}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 2 },
  large: { fontSize: 36, fontWeight: '800', letterSpacing: -0.5 },
  small: { fontSize: 22, fontWeight: '800' },
  tagline: { fontSize: 15, fontWeight: '600' },
});
