import type { PropsWithChildren } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';

import { colors } from '../constants/theme';
import { BACOLOD, type Point, toLatLng } from '../lib/geo';

type Props = {
  route: Point[];
  onPress?: (point: Point) => void;
  style?: StyleProp<ViewStyle>;
  // What to frame at first, when it is not the route.
  focus?: Point[];
};

// A region that fits every point, with a margin.
function regionFor(points: Point[]) {
  const all = points.length ? points : [BACOLOD];
  const lats = all.map((p) => p[0]);
  const lngs = all.map((p) => p[1]);
  const mid = (v: number[]) => (Math.min(...v) + Math.max(...v)) / 2;
  const span = (v: number[]) => Math.max((Math.max(...v) - Math.min(...v)) * 1.4, 0.02);
  return {
    latitude: mid(lats),
    longitude: mid(lngs),
    latitudeDelta: span(lats),
    longitudeDelta: span(lngs),
  };
}

export function RouteMap({ route, onPress, style, focus, children }: PropsWithChildren<Props>) {
  const finish = route.length > 1 ? route[route.length - 1] : null;

  return (
    <MapView
      style={style}
      initialRegion={regionFor(focus ?? route)}
      onPress={
        onPress &&
        ((e) => {
          const { latitude, longitude } = e.nativeEvent.coordinate;
          onPress([latitude, longitude]);
        })
      }>
      {route.length > 0 && <Marker coordinate={toLatLng(route[0])} title="Start" pinColor="green" />}
      {finish && <Marker coordinate={toLatLng(finish)} title="Finish" pinColor="red" />}
      {finish && (
        <Polyline coordinates={route.map(toLatLng)} strokeColor={colors.primary} strokeWidth={4} />
      )}
      {children}
    </MapView>
  );
}
