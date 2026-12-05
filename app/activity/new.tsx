import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Keyboard, StyleSheet, Text } from 'react-native';

import { Button } from '../../components/Button';
import { Chips } from '../../components/Chips';
import { Field } from '../../components/Field';
import { Message } from '../../components/Message';
import { RoutePicker } from '../../components/RoutePicker';
import { Screen } from '../../components/Screen';
import { colors } from '../../constants/theme';
import {
  type ActivityType,
  createActivity,
  type Difficulty,
  DIFFICULTY_HINT,
  formatWhen,
} from '../../lib/activities';
import type { Point } from '../../lib/geo';
import { useSession } from '../../lib/session';

export default function NewActivity() {
  const userId = useSession().session?.user.id;
  const [type, setType] = useState<ActivityType>('run');
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  // Default: the next full hour, a day from now.
  const [start, setStart] = useState(() => {
    const d = new Date(Date.now() + 25 * 3600_000);
    d.setMinutes(0, 0, 0);
    return d;
  });
  const [hours, setHours] = useState(1);
  const [meetup, setMeetup] = useState('');
  const [finish, setFinish] = useState('');
  const [route, setRoute] = useState<Point[]>([]);
  const [mapOpen, setMapOpen] = useState(false);
  const [distance, setDistance] = useState('');
  const [slots, setSlots] = useState('10');
  const [noDrop, setNoDrop] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Android shows date and time as two separate system dialogs.
  function pick(mode: 'date' | 'time') {
    DateTimePickerAndroid.open({
      value: start,
      mode,
      minimumDate: mode === 'date' ? new Date() : undefined,
      onValueChange: (_event, date) => setStart(date),
    });
  }

  async function onSave() {
    const km = distance.trim() ? Number(distance.replace(',', '.')) : null;
    const max = Number(slots);
    let problem: string | null = null;
    if (!title.trim()) problem = 'Add a title.';
    else if (!meetup.trim()) problem = 'Add a starting point.';
    else if (start.getTime() <= Date.now()) problem = 'Pick a start time in the future.';
    else if (km !== null && !(km > 0 && km < 10000)) problem = 'Distance must be above 0.';
    else if (!(Number.isInteger(max) && max >= 1 && max <= 1000))
      problem = 'Slots must be a whole number from 1 to 1000.';
    if (problem || !userId) return setError(problem);

    setBusy(true);
    setError(null);
    try {
      const id = await createActivity({
        host_id: userId,
        type,
        difficulty,
        title: title.trim(),
        description: description.trim(),
        start_at: start.toISOString(),
        end_at: new Date(start.getTime() + hours * 3600_000).toISOString(),
        meetup_name: meetup.trim(),
        finish_name: finish.trim() || null,
        distance_km: km,
        max_slots: max,
        no_drop: type === 'ride' && noDrop === 1,
        meetup_lat: route[0]?.[0] ?? null,
        meetup_lng: route[0]?.[1] ?? null,
        route: route.length ? route : null,
      });
      router.replace({ pathname: '/activity/[id]', params: { id } });
    } catch {
      setError('Could not create the activity. Check your connection and try again.');
      setBusy(false);
    }
  }

  return (
    <Screen top>
      <Chips
        label="Type"
        value={type}
        onChange={setType}
        options={[
          { value: 'run', label: 'Run' },
          { value: 'ride', label: 'Ride' },
          { value: 'workout', label: 'Workout' },
        ]}
      />
      <Chips
        label="Intensity"
        value={difficulty}
        onChange={setDifficulty}
        options={[
          { value: 'easy', label: 'Easy' },
          { value: 'moderate', label: 'Moderate' },
          { value: 'hard', label: 'Hard' },
        ]}
      />
      <Text style={styles.hint}>{DIFFICULTY_HINT[type][difficulty]}</Text>
      {type === 'ride' && (
        <Chips
          label="No-drop (wait for everyone)"
          value={noDrop}
          onChange={setNoDrop}
          options={[
            { value: 0, label: 'No' },
            { value: 1, label: 'Yes' },
          ]}
        />
      )}
      <Field label="Title" value={title} onChangeText={setTitle} maxLength={100} />
      <Field
        label="Details (optional)"
        value={description}
        onChangeText={setDescription}
        maxLength={2000}
        multiline
      />
      <Text style={styles.when}>Starts {formatWhen(start.toISOString())}</Text>
      <Button variant="link" title="Change date" onPress={() => pick('date')} />
      <Button variant="link" title="Change time" onPress={() => pick('time')} />
      <Chips
        label="Duration"
        value={hours}
        onChange={setHours}
        options={[
          { value: 0.5, label: '30 min' },
          { value: 1, label: '1 h' },
          { value: 2, label: '2 h' },
          { value: 3, label: '3 h' },
          { value: 5, label: '5 h' },
        ]}
      />
      <Field label="Starting point" value={meetup} onChangeText={setMeetup} maxLength={120} />
      <Field label="Finish (optional)" value={finish} onChangeText={setFinish} maxLength={120} />
      <Button
        variant="link"
        title={route.length ? `Edit map route (${route.length} points)` : 'Pin route on map (optional)'}
        onPress={() => {
          Keyboard.dismiss();
          setMapOpen(true);
        }}
      />
      <RoutePicker
        visible={mapOpen}
        route={route}
        onChange={setRoute}
        onClose={() => setMapOpen(false)}
      />
      <Field
        label="Distance in km (optional)"
        value={distance}
        onChangeText={setDistance}
        keyboardType="decimal-pad"
      />
      <Field label="Slots" value={slots} onChangeText={setSlots} keyboardType="number-pad" />
      <Message text={error} error />
      <Button title="Create activity" onPress={onSave} loading={busy} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hint: { color: colors.muted, fontSize: 14 },
  when: { color: colors.text, fontSize: 16, fontWeight: '600' },
});
