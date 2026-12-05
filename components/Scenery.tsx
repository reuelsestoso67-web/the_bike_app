import { StyleSheet } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { colors } from '../constants/theme';

// Drawn landscape after the brand board: sky, sun, mountains, pines, hills and a
// winding trail. Fills its parent; the bottom edge curves into the page colour.
// Code-drawn so it stays sharp and costs no download.

const W = 360;
const H = 300;

// A three-tier pine, centred on x with its base at y.
function pine(x: number, y: number, h: number) {
  const w = h * 0.55;
  const tier = (top: number, bottom: number, half: number) =>
    `M${x} ${top} L${x + half} ${bottom} L${x - half} ${bottom}Z`;
  return [
    tier(y - h, y - h * 0.55, w * 0.32),
    tier(y - h * 0.75, y - h * 0.28, w * 0.42),
    tier(y - h * 0.5, y - h * 0.08, w * 0.5),
    `M${x - h * 0.04} ${y - h * 0.1} H${x + h * 0.04} V${y} H${x - h * 0.04}Z`,
  ].join(' ');
}

const FAR_PINES = [
  [20, 196, 30], [36, 200, 24], [300, 190, 32], [318, 196, 26], [336, 192, 30],
] as const;
const NEAR_PINES = [
  [12, 236, 48], [40, 242, 38], [318, 232, 50], [346, 238, 40],
] as const;

export function Scenery() {
  return (
    <Svg
      style={StyleSheet.absoluteFill}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMax slice"
      accessible={false}>
      <Defs>
        <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#cfe9c4" />
          <Stop offset="0.7" stopColor="#eef7e6" />
        </LinearGradient>
        <RadialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor={colors.accent} stopOpacity={0.55} />
          <Stop offset="1" stopColor={colors.accent} stopOpacity={0} />
        </RadialGradient>
      </Defs>

      <Rect width={W} height={H} fill="url(#sky)" />

      {/* Sun with a soft halo */}
      <Circle cx="286" cy="70" r="46" fill="url(#glow)" />
      <Circle cx="286" cy="70" r="20" fill={colors.accent} />

      {/* Clouds */}
      <G fill="#ffffff" opacity={0.85}>
        <Path d="M84 40 a14 14 0 0 1 26 -6 a11 11 0 0 1 18 8 h-44z" />
        <Path d="M196 46 a11 11 0 0 1 20 -5 a9 9 0 0 1 15 6 h-35z" />
      </G>

      {/* Birds */}
      <G stroke={colors.primary} strokeWidth={1.6} fill="none" strokeLinecap="round" opacity={0.6}>
        <Path d="M150 62 q5 -5 10 0 q5 -5 10 0" />
        <Path d="M176 50 q4 -4 8 0 q4 -4 8 0" />
      </G>

      {/* Far mountains */}
      <Path
        d="M0 170 L48 118 L82 146 L132 92 L182 140 L222 108 L268 150 L314 112 L360 150 V300 H0Z"
        fill="#b5d8ab"
      />
      <Path d="M132 92 L146 107 L138 105 L132 112 L126 104 L118 107Z" fill="#eef7e6" opacity={0.8} />
      <Path d="M314 112 L326 124 L319 123 L314 128 L309 122 L302 124Z" fill="#eef7e6" opacity={0.8} />

      {/* Mid hills and far pines */}
      <Path d="M0 196 Q80 160 170 186 T360 180 V300 H0Z" fill="#7fbb88" />
      <Path d={FAR_PINES.map(([x, y, h]) => pine(x, y, h)).join(' ')} fill="#3f8a63" />

      {/* Near hill with the trail */}
      <Path d="M0 236 Q110 196 210 222 T360 214 V300 H0Z" fill="#3f8a63" />
      <Path
        d="M150 300 C168 270 236 262 214 240 C200 228 236 220 262 218"
        stroke="#e9f3dc"
        strokeWidth={10}
        strokeLinecap="round"
        fill="none"
        opacity={0.9}
      />
      <Path d={NEAR_PINES.map(([x, y, h]) => pine(x, y, h)).join(' ')} fill={colors.primary} />

      {/* Curve into the page */}
      <Path d={`M0 280 Q180 250 360 280 V${H} H0Z`} fill={colors.background} />
    </Svg>
  );
}
