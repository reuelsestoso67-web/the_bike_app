import type { ActivityType } from './activities';

// Stand-ins until people can add their own photo. See assets/defaults/CREDITS.md.
export const DEFAULT_PHOTO: Record<ActivityType, number> = {
  ride: require('../assets/defaults/ride.jpg'),
  run: require('../assets/defaults/run.jpg'),
  workout: require('../assets/defaults/workout.jpg'),
};
