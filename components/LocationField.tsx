import { useEffect, useRef, useState } from 'react';
import { Keyboard, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, space, TOUCH } from '../constants/theme';
import type { Point } from '../lib/geo';
import { type Place, POPULAR_PLACES, searchPlaces } from '../lib/places';
import { Button } from './Button';
import { Field } from './Field';
import { MapPin } from './icons';
import { RouteMap } from './RouteMap';

type Props = {
  label: string;
  name: string;
  point: Point | null;
  onChange: (name: string, point: Point | null) => void;
};

// Type to search and tap a result, or use the pin button for unlisted spots.
export function LocationField({ label, name, point, onChange }: Props) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Place[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [draft, setDraft] = useState<Point | null>(null);
  const [focused, setFocused] = useState(false);
  // A hand-placed pin stays when renamed; a searched one does not.
  const pinned = useRef(false);

  useEffect(() => {
    setResults([]);
    setNote(null);
    if (query.trim().length < 3) return;
    const abort = new AbortController();
    // Wait for a pause in typing before searching.
    const timer = setTimeout(async () => {
      setNote('Searching…');
      try {
        const found = await searchPlaces(query.trim(), abort.signal);
        setResults(found);
        setNote(found.length ? null : 'No match. Use the pin button to mark it.');
      } catch {
        if (!abort.signal.aborted) setNote('Search unavailable. You can still pin it.');
      }
    }, 500);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [query]);

  // Also shown again after picking one, with that row highlighted.
  const popular =
    focused && (!name.trim() || POPULAR_PLACES.some((p) => p.name === name));
  const options = popular ? POPULAR_PLACES : results;

  function type(text: string) {
    setQuery(text);
    onChange(text, pinned.current ? point : null);
  }

  function choose(place: Place) {
    pinned.current = false;
    setQuery('');
    onChange(place.name, place.point);
    Keyboard.dismiss();
  }

  function usePin() {
    if (draft) {
      pinned.current = true;
      setQuery('');
      onChange(name.trim() || 'Pinned spot', draft);
    }
    setMapOpen(false);
  }

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <View style={styles.field}>
          <Field
            label={label}
            value={name}
            onChangeText={type}
            maxLength={120}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
          />
        </View>
        <Pressable
          style={[styles.pin, point && styles.pinSet]}
          onPress={() => {
            Keyboard.dismiss();
            setDraft(point);
            setMapOpen(true);
          }}
          accessibilityRole="button"
          accessibilityLabel={`Pin ${label} on the map`}>
          <MapPin
            size={24}
            color={point ? colors.onPrimary : colors.primary}
            weight={point ? 'fill' : 'regular'}
          />
        </Pressable>
      </View>
      {point && <Text style={styles.note}>Marked on the map</Text>}
      {note && <Text style={styles.note}>{note}</Text>}
      {options.length > 0 && (
        <View style={styles.menu}>
          {popular && <Text style={styles.heading}>Popular spots, or type to search</Text>}
          <ScrollView style={styles.list} nestedScrollEnabled keyboardShouldPersistTaps="handled">
            {options.map((r) => (
              <Pressable
                key={`${r.point[0]},${r.point[1]}`}
                style={({ pressed }) => [
                  styles.option,
                  (pressed || r.name === name) && styles.optionActive,
                ]}
                onPress={() => choose(r)}
                accessibilityRole="button"
                accessibilityState={{ selected: r.name === name }}>
                <Text style={styles.optionName}>{r.name}</Text>
                {!!r.detail && <Text style={styles.note}>{r.detail}</Text>}
              </Pressable>
            ))}
          </ScrollView>
          <Text style={styles.credit}>© OpenStreetMap contributors</Text>
        </View>
      )}

      <Modal visible={mapOpen} animationType="slide" onRequestClose={() => setMapOpen(false)}>
        <View style={[styles.modal, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
          <Text style={styles.help}>Tap the map to mark the {label.toLowerCase()}.</Text>
          {mapOpen && (
            <RouteMap style={styles.map} route={draft ? [draft] : []} onPress={setDraft} />
          )}
          <View style={styles.actions}>
            <Button title="Use this spot" onPress={usePin} disabled={!draft} />
            <Button variant="link" title="Cancel" onPress={() => setMapOpen(false)} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 4 },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  field: { flex: 1 },
  pin: {
    width: TOUCH + 2,
    height: TOUCH + 2,
    borderRadius: 14,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinSet: { backgroundColor: colors.primary },
  note: { color: colors.muted, fontSize: 13 },
  menu: {
    marginTop: 4,
    padding: 6,
    borderRadius: 16,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: colors.line,
    backgroundColor: colors.card,
  },
  // About four rows, so the menu stays above the keyboard; the rest scrolls.
  list: { maxHeight: 220 },
  heading: { color: colors.muted, fontSize: 13, paddingHorizontal: 12, paddingVertical: 6 },
  option: {
    minHeight: TOUCH,
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  optionActive: { backgroundColor: colors.primarySoft },
  optionName: { color: colors.text, fontSize: 16, fontWeight: '600' },
  credit: { color: colors.muted, fontSize: 11, paddingHorizontal: 12, paddingTop: 4 },
  modal: { flex: 1, backgroundColor: colors.background },
  help: { padding: space.md, color: colors.text, fontSize: 15 },
  map: { flex: 1 },
  actions: { padding: space.sm, gap: 4 },
});
