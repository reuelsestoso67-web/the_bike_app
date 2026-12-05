import type { PropsWithChildren, Ref } from 'react';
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
  satellite?: boolean;
  ref?: Ref<MapView>;
  // The phone's own blue dot. Needs location permission; nothing is uploaded.
  showsUser?: boolean;
  onUserMoved?: (point: Point) => void;
  onReady?: () => void;
};

// Calm base map, so routes and people stand out (Google maps on Android).
const CALM = [
  { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'landscape', stylers: [{ color: '#eef1ea' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#d5e8cc' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#ffffff' }] },
  { featureType: 'water', stylers: [{ color: '#bfe0f2' }] },
];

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

export function RouteMap({ route, onPress, style, focus, satellite, children, ref, showsUser, onUserMoved, onReady }: PropsWithChildren<Props>) {
  const finish = route.length > 1 ? route[route.length - 1] : null;

  return (
    <MapView
      ref={ref}
      style={style}
      onMapReady={onReady}
      showsUserLocation={showsUser}
      showsMyLocationButton={false}
      onUserLocationChange={
        onUserMoved &&
        ((e) => {
          const c = e.nativeEvent.coordinate;
          if (c) onUserMoved([c.latitude, c.longitude]);
        })
      }
      customMapStyle={CALM}
      mapType={satellite ? 'hybrid' : 'standard'}
      toolbarEnabled={false}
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
        <Polyline coordinates={route.map(toLatLng)} strokeColor={colors.gps} strokeWidth={6} />
      )}
      {children}
    </MapView>
  );
}
