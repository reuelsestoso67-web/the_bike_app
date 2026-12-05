import { Image, type ImageStyle, type StyleProp } from 'react-native';

import { MASCOT } from '../constants/app';

// Ollie the otter, cut from Ron's mascot sheet (assets/ollie).
const POSES = {
  hero: require('../assets/ollie/hero.png'),
  happy: require('../assets/ollie/happy.png'),
  excited: require('../assets/ollie/excited.png'),
  encouraging: require('../assets/ollie/encouraging.png'),
  thinking: require('../assets/ollie/thinking.png'),
  sad: require('../assets/ollie/sad.png'),
  surprised: require('../assets/ollie/surprised.png'),
  running: require('../assets/ollie/running.png'),
  cycling: require('../assets/ollie/cycling.png'),
  walking: require('../assets/ollie/walking.png'),
  resting: require('../assets/ollie/resting.png'),
  stretching: require('../assets/ollie/stretching.png'),
  celebrating: require('../assets/ollie/celebrating.png'),
  hi: require('../assets/ollie/hi.png'),
  love: require('../assets/ollie/love.png'),
  cool: require('../assets/ollie/cool.png'),
  map: require('../assets/ollie/map.png'),
  sleeping: require('../assets/ollie/sleeping.png'),
  takeBreak: require('../assets/ollie/take-break.png'),
  letsGo: require('../assets/ollie/lets-go.png'),
  keepGoing: require('../assets/ollie/keep-going.png'),
  rideTogether: require('../assets/ollie/ride-together.png'),
  youGotThis: require('../assets/ollie/you-got-this.png'),
};

export type Pose = keyof typeof POSES;

type Props = { pose: Pose; size?: number; style?: StyleProp<ImageStyle>; label?: string };

// Decorative by default; pass label when the picture carries meaning.
export function Ollie({ pose, size = 120, style, label }: Props) {
  return (
    <Image
      source={POSES[pose]}
      style={[{ width: size, height: size }, style]}
      resizeMode="contain"
      accessible={!!label}
      accessibilityLabel={label ?? `${MASCOT} the otter`}
      accessibilityElementsHidden={!label}
      importantForAccessibility={label ? 'yes' : 'no-hide-descendants'}
    />
  );
}
