import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, StyleSheet, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import type { PlayerNearMeScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { DataService } from '../../../services/data.service';
import type { Venue } from '../../../types/models';

type Props = PlayerNearMeScreenProps<'NearMe'>;

type LatLng = { latitude: number; longitude: number };
type Gate = 'checking' | 'ask' | 'blocked' | 'map';

// Fallback centre when location is off/unavailable — covers all Dhaka venues.
const DHAKA: LatLng = { latitude: 23.8103, longitude: 90.4125 };
const CITY_DELTA = { latitudeDelta: 0.16, longitudeDelta: 0.16 };
const NEAR_DELTA = { latitudeDelta: 0.05, longitudeDelta: 0.05 };

function haversineKm(a: LatLng, b: LatLng) {
  const rad = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * rad;
  const dLon = (b.longitude - a.longitude) * rad;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(s));
}

function shortPrice(rate: number) {
  return rate >= 1000 ? `৳${(rate / 1000).toFixed(1).replace(/\.0$/, '')}k` : `৳${rate}`;
}

export default function NearMeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView>(null);
  const [gate, setGate] = useState<Gate>('checking');
  const [coords, setCoords] = useState<LatLng | null>(null);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => { DataService.getVenues().then(setVenues).catch(() => {}); }, []);

  // Skip the gate entirely if permission was already granted.
  useEffect(() => {
    (async () => {
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status === 'granted') {
        setGate('map');
        locate();
      } else {
        setGate('ask');
      }
    })();
  }, []);

  const locate = async () => {
    try {
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
    } catch {
      // Simulator / GPS unavailable — the city fallback region still shows every ground.
    }
  };

  // Follow the user only when they're near a ground; a user far from every venue
  // would otherwise be centred on an empty map with all pins off-screen.
  const framed = useRef(false);
  useEffect(() => {
    if (framed.current || !coords || venues.length === 0) return;
    framed.current = true;
    const nearestKm = Math.min(...venues.map((v) => haversineKm(coords, v.location)));
    if (nearestKm <= 50) {
      mapRef.current?.animateToRegion({ ...coords, ...NEAR_DELTA }, 600);
    }
  }, [coords, venues]);

  const requestAccess = async () => {
    const { status, canAskAgain } = await Location.requestForegroundPermissionsAsync();
    if (status === 'granted') {
      setGate('map');
      locate();
    } else if (!canAskAgain) {
      setGate('blocked');
    }
  };

  const q = query.trim().toLowerCase();
  const visible = useMemo(
    () => (q
      ? venues.filter((v) =>
          v.name.toLowerCase().includes(q) ||
          v.address.toLowerCase().includes(q) ||
          v.city.toLowerCase().includes(q))
      : venues),
    [venues, q],
  );

  const selected = visible.find((v) => v.venueId === selectedId) ?? null;

  const selectVenue = (v: Venue) => {
    setSelectedId(v.venueId);
    mapRef.current?.animateToRegion({ ...v.location, ...NEAR_DELTA }, 400);
  };

  const distanceFor = (v: Venue) =>
    coords ? haversineKm(coords, v.location) : v.distanceKm;

  // ── Permission gate (shown until the user decides) ─────────────────────────
  if (gate !== 'map') {
    const blocked = gate === 'blocked';
    return (
      <View style={[styles.gate, { paddingTop: insets.top, paddingBottom: insets.bottom + Spacing[4] }]}>
        <View style={styles.gateBody}>
          <View style={styles.globe}>
            <Icon name="earth" size={56} color={Colors.primary} />
            <View style={styles.globePin}>
              <Icon name="location" size={16} color={Colors.white} />
            </View>
          </View>
          <Text style={styles.gateTitle}>{blocked ? 'Location access is off' : 'Allow location access'}</Text>
          <Text style={styles.gateCopy}>
            {blocked
              ? 'Location permission was denied. Enable it in your phone’s settings to see grounds near you.'
              : 'We use this to show nearby grounds. You can edit access in your phone’s settings.'}
          </Text>
        </View>

        <View style={styles.gateFooter}>
          <Text style={styles.finePrint}>
            By allowing access, you consent to share your location with Eturf to find grounds near
            you, as stated in our <Text style={styles.finePrintLink}>Privacy Policy</Text>.
          </Text>
          {gate === 'checking' ? null : blocked ? (
            <Button label="Open Settings" size="lg" onPress={() => Linking.openSettings()} />
          ) : (
            <Button label="Allow access" size="lg" onPress={requestAccess} />
          )}
          <TouchableOpacity onPress={() => setGate('map')} style={styles.skipBtn}>
            <Text style={styles.skipText}>Continue without location</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ── Map ─────────────────────────────────────────────────────────────────────
  return (
    <View style={styles.screen}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={{ ...(coords ?? DHAKA), ...CITY_DELTA }}
        showsUserLocation
        showsMyLocationButton={false}
        onPress={(e) => { if (e.nativeEvent.action !== 'marker-press') setSelectedId(null); }}
      >
        {visible.map((v) => {
          const isSelected = v.venueId === selectedId;
          return (
            <Marker
              key={v.venueId}
              coordinate={v.location}
              anchor={{ x: 0.5, y: 0.5 }}
              onPress={(e) => { e.stopPropagation(); selectVenue(v); }}
            >
              <View style={[styles.pin, isSelected && styles.pinSelected]}>
                <Text style={styles.pinText}>{shortPrice(v.dayRate)}</Text>
              </View>
            </Marker>
          );
        })}
      </MapView>

      {/* Search overlay */}
      <View style={[styles.searchWrap, { top: insets.top + Spacing[3] }]}>
        <View style={styles.searchBar}>
          <Icon name="search" size={18} color={Colors.textTertiary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search grounds"
            placeholderTextColor={Colors.textTertiary}
            style={styles.searchInput}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')} hitSlop={hit}>
              <Icon name="close-circle" size={18} color={Colors.textTertiary} />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity
          style={styles.countPill}
          activeOpacity={0.8}
          disabled={visible.length === 0}
          onPress={() => {
            setSelectedId(null);
            mapRef.current?.fitToCoordinates(visible.map((v) => v.location), {
              edgePadding: { top: 80, right: 60, bottom: 80, left: 60 },
              animated: true,
            });
          }}
        >
          <Text style={styles.countText}>
            {visible.length} {visible.length === 1 ? 'ground' : 'grounds'} nearby
          </Text>
        </TouchableOpacity>
      </View>

      {/* Recenter */}
      <TouchableOpacity
        style={[styles.fab, { bottom: (selected ? 148 : 0) + Spacing[5] }]}
        activeOpacity={0.85}
        onPress={() => (coords ? mapRef.current?.animateToRegion({ ...coords, ...NEAR_DELTA }, 600) : requestAccess())}
      >
        <Icon name="locate" size={20} color={Colors.primary} />
      </TouchableOpacity>

      {/* Selected ground card */}
      {selected && (
        <TouchableOpacity
          activeOpacity={0.92}
          style={[styles.card, { bottom: Spacing[5] }]}
          onPress={() => navigation.navigate('GroundDetails', { venueId: selected.venueId })}
        >
          <Image source={{ uri: selected.coverImage }} style={styles.cardImage} />
          <View style={styles.cardBody}>
            <Text style={styles.cardName} numberOfLines={1}>{selected.name}</Text>
            <View style={styles.cardMetaRow}>
              <Icon name="location-outline" size={13} color={Colors.textSecondary} />
              <Text style={styles.cardAddress} numberOfLines={1}>{selected.address}</Text>
            </View>
            <View style={styles.cardMetaRow}>
              <Icon name="star" size={13} color="#F5A623" />
              <Text style={styles.cardMeta}>{selected.avgRating.toFixed(1)}</Text>
              {distanceFor(selected) != null && (
                <Text style={styles.cardMeta}>· {distanceFor(selected)!.toFixed(1)} km away</Text>
              )}
              <Text style={styles.cardPrice}>{shortPrice(selected.dayRate)}<Text style={styles.cardPriceUnit}>/hr</Text></Text>
            </View>
          </View>
          <View style={styles.cardChevron}>
            <Icon name="chevron-forward" size={18} color={Colors.primary} />
          </View>
        </TouchableOpacity>
      )}
    </View>
  );
}

const hit = { top: 8, bottom: 8, left: 8, right: 8 };

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  // ── Permission gate ──
  gate: { flex: 1, backgroundColor: Colors.card, paddingHorizontal: Spacing[6] },
  gateBody: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  globe: {
    width: 120, height: 120, borderRadius: 60, backgroundColor: Colors.primaryLight,
    alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[6],
  },
  globePin: {
    position: 'absolute', top: 2, right: 2, width: 30, height: 30, borderRadius: 15,
    backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: Colors.card,
  },
  gateTitle: {
    fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'],
    color: Colors.textPrimary, marginBottom: Spacing[2], textAlign: 'center',
  },
  gateCopy: {
    fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base,
    color: Colors.textSecondary, textAlign: 'center', lineHeight: 22, maxWidth: 300,
  },
  gateFooter: { gap: Spacing[3] },
  finePrint: {
    fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs,
    color: Colors.textTertiary, textAlign: 'center', lineHeight: 17,
    paddingHorizontal: Spacing[4], marginBottom: Spacing[1],
  },
  finePrintLink: { color: Colors.textSecondary, textDecorationLine: 'underline' },
  skipBtn: { alignItems: 'center', paddingVertical: Spacing[2] },
  skipText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },

  // ── Map overlays ──
  searchWrap: { position: 'absolute', left: Spacing[5], right: Spacing[5], gap: Spacing[2] },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[2],
    backgroundColor: Colors.card, borderRadius: BorderRadius.full, height: 48,
    paddingHorizontal: Spacing[4],
    shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12, shadowRadius: 12, elevation: 6,
  },
  searchInput: { flex: 1, fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  countPill: {
    alignSelf: 'center', backgroundColor: Colors.card, borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing[3], paddingVertical: Spacing[1.5],
    shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1, shadowRadius: 8, elevation: 4,
  },
  countText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: Colors.textSecondary },

  pin: {
    backgroundColor: Colors.textPrimary, borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing[2.5], paddingVertical: Spacing[1.5],
    borderWidth: 2, borderColor: Colors.white,
    shadowColor: Colors.black, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25, shadowRadius: 4, elevation: 4,
  },
  pinSelected: { backgroundColor: Colors.primary, transform: [{ scale: 1.12 }] },
  pinText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: Colors.white },

  fab: {
    position: 'absolute', right: Spacing[5], width: 48, height: 48, borderRadius: 24,
    backgroundColor: Colors.card, alignItems: 'center', justifyContent: 'center',
    shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15, shadowRadius: 10, elevation: 6,
  },

  card: {
    position: 'absolute', left: Spacing[5], right: Spacing[5],
    flexDirection: 'row', alignItems: 'center', gap: Spacing[3],
    backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[3],
    shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16, shadowRadius: 20, elevation: 8,
  },
  cardImage: { width: 84, height: 84, borderRadius: BorderRadius.xl, backgroundColor: Colors.interactive },
  cardBody: { flex: 1, gap: 3 },
  cardName: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  cardMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardAddress: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, flex: 1 },
  cardMeta: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
  cardPrice: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: Colors.primary, marginLeft: 'auto' },
  cardPriceUnit: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.xs, color: Colors.textSecondary },
  cardChevron: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.primaryLight,
    alignItems: 'center', justifyContent: 'center',
  },
});
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, StyleSheet, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import type { PlayerNearMeScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';
import { DataService } from '../../../services/data.service';
import type { Venue } from '../../../types/models';

type Props = PlayerNearMeScreenProps<'NearMe'>;

type LatLng = { latitude: number; longitude: number };
type Gate = 'checking' | 'ask' | 'blocked' | 'map';

// Fallback centre when location is off/unavailable — covers all Dhaka venues.
const DHAKA: LatLng = { latitude: 23.8103, longitude: 90.4125 };
const CITY_DELTA = { latitudeDelta: 0.16, longitudeDelta: 0.16 };
const NEAR_DELTA = { latitudeDelta: 0.05, longitudeDelta: 0.05 };

function haversineKm(a: LatLng, b: LatLng) {
  const rad = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * rad;
  const dLon = (b.longitude - a.longitude) * rad;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(s));
}

function shortPrice(rate: number) {
  return rate >= 1000 ? `৳${(rate / 1000).toFixed(1).replace(/\.0$/, '')}k` : `৳${rate}`;
}

export default function NearMeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView>(null);
  const [gate, setGate] = useState<Gate>('checking');
  const [coords, setCoords] = useState<LatLng | null>(null);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => { DataService.getVenues().then(setVenues).catch(() => {}); }, []);

  // Skip the gate entirely if permission was already granted.
  useEffect(() => {
    (async () => {
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status === 'granted') {
        setGate('map');
        locate();
      } else {
        setGate('ask');
      }
    })();
  }, []);

  const locate = async () => {
    try {
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
    } catch {
      // Simulator / GPS unavailable — the city fallback region still shows every ground.
    }
  };

  // Follow the user only when they're near a ground; a user far from every venue
  // would otherwise be centred on an empty map with all pins off-screen.
  const framed = useRef(false);
  useEffect(() => {
    if (framed.current || !coords || venues.length === 0) return;
    framed.current = true;
    const nearestKm = Math.min(...venues.map((v) => haversineKm(coords, v.location)));
    if (nearestKm <= 50) {
      mapRef.current?.animateToRegion({ ...coords, ...NEAR_DELTA }, 600);
    }
  }, [coords, venues]);

  const requestAccess = async () => {
    const { status, canAskAgain } = await Location.requestForegroundPermissionsAsync();
    if (status === 'granted') {
      setGate('map');
      locate();
    } else if (!canAskAgain) {
      setGate('blocked');
    }
  };

  const q = query.trim().toLowerCase();
  const visible = useMemo(
    () => (q
      ? venues.filter((v) =>
          v.name.toLowerCase().includes(q) ||
          v.address.toLowerCase().includes(q) ||
          v.city.toLowerCase().includes(q))
      : venues),
    [venues, q],
  );

  const selected = visible.find((v) => v.venueId === selectedId) ?? null;

  const selectVenue = (v: Venue) => {
    setSelectedId(v.venueId);
    mapRef.current?.animateToRegion({ ...v.location, ...NEAR_DELTA }, 400);
  };

  const distanceFor = (v: Venue) =>
    coords ? haversineKm(coords, v.location) : v.distanceKm;

  // ── Permission gate (shown until the user decides) ─────────────────────────
  if (gate !== 'map') {
    const blocked = gate === 'blocked';
    return (
      <View style={[styles.gate, { paddingTop: insets.top, paddingBottom: insets.bottom + Spacing[4] }]}>
        <View style={styles.gateBody}>
          <View style={styles.globe}>
            <Icon name="earth" size={56} color={Colors.primary} />
            <View style={styles.globePin}>
              <Icon name="location" size={16} color={Colors.white} />
            </View>
          </View>
          <Text style={styles.gateTitle}>{blocked ? 'Location access is off' : 'Allow location access'}</Text>
          <Text style={styles.gateCopy}>
            {blocked
              ? 'Location permission was denied. Enable it in your phone’s settings to see grounds near you.'
              : 'We use this to show nearby grounds. You can edit access in your phone’s settings.'}
          </Text>
        </View>

        <View style={styles.gateFooter}>
          <Text style={styles.finePrint}>
            By allowing access, you consent to share your location with Eturf to find grounds near
            you, as stated in our <Text style={styles.finePrintLink}>Privacy Policy</Text>.
          </Text>
          {gate === 'checking' ? null : blocked ? (
            <Button label="Open Settings" size="lg" onPress={() => Linking.openSettings()} />
          ) : (
            <Button label="Allow access" size="lg" onPress={requestAccess} />
          )}
          <TouchableOpacity onPress={() => setGate('map')} style={styles.skipBtn}>
            <Text style={styles.skipText}>Continue without location</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ── Map ─────────────────────────────────────────────────────────────────────
  return (
    <View style={styles.screen}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={{ ...(coords ?? DHAKA), ...CITY_DELTA }}
        showsUserLocation
        showsMyLocationButton={false}
        onPress={(e) => { if (e.nativeEvent.action !== 'marker-press') setSelectedId(null); }}
      >
        {visible.map((v) => {
          const isSelected = v.venueId === selectedId;
          return (
            <Marker
              key={v.venueId}
              coordinate={v.location}
              anchor={{ x: 0.5, y: 0.5 }}
              onPress={(e) => { e.stopPropagation(); selectVenue(v); }}
            >
              <View style={[styles.pin, isSelected && styles.pinSelected]}>
                <Text style={styles.pinText}>{shortPrice(v.dayRate)}</Text>
              </View>
            </Marker>
          );
        })}
      </MapView>

      {/* Search overlay */}
      <View style={[styles.searchWrap, { top: insets.top + Spacing[3] }]}>
        <View style={styles.searchBar}>
          <Icon name="search" size={18} color={Colors.textTertiary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search grounds"
            placeholderTextColor={Colors.textTertiary}
            style={styles.searchInput}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')} hitSlop={hit}>
              <Icon name="close-circle" size={18} color={Colors.textTertiary} />
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.countPill}>
          <Text style={styles.countText}>
            {visible.length} {visible.length === 1 ? 'ground' : 'grounds'} nearby
          </Text>
        </View>
      </View>

      {/* Recenter */}
      <TouchableOpacity
        style={[styles.fab, { bottom: (selected ? 148 : 0) + Spacing[5] }]}
        activeOpacity={0.85}
        onPress={() => (coords ? mapRef.current?.animateToRegion({ ...coords, ...NEAR_DELTA }, 600) : requestAccess())}
      >
        <Icon name="locate" size={20} color={Colors.primary} />
      </TouchableOpacity>

      {/* Selected ground card */}
      {selected && (
        <TouchableOpacity
          activeOpacity={0.92}
          style={[styles.card, { bottom: Spacing[5] }]}
          onPress={() => navigation.navigate('GroundDetails', { venueId: selected.venueId })}
        >
          <Image source={{ uri: selected.coverImage }} style={styles.cardImage} />
          <View style={styles.cardBody}>
            <Text style={styles.cardName} numberOfLines={1}>{selected.name}</Text>
            <View style={styles.cardMetaRow}>
              <Icon name="location-outline" size={13} color={Colors.textSecondary} />
              <Text style={styles.cardAddress} numberOfLines={1}>{selected.address}</Text>
            </View>
            <View style={styles.cardMetaRow}>
              <Icon name="star" size={13} color="#F5A623" />
              <Text style={styles.cardMeta}>{selected.avgRating.toFixed(1)}</Text>
              {distanceFor(selected) != null && (
                <Text style={styles.cardMeta}>· {distanceFor(selected)!.toFixed(1)} km away</Text>
              )}
              <Text style={styles.cardPrice}>{shortPrice(selected.dayRate)}<Text style={styles.cardPriceUnit}>/hr</Text></Text>
            </View>
          </View>
          <View style={styles.cardChevron}>
            <Icon name="chevron-forward" size={18} color={Colors.primary} />
          </View>
        </TouchableOpacity>
      )}
    </View>
  );
}

const hit = { top: 8, bottom: 8, left: 8, right: 8 };

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  // ── Permission gate ──
  gate: { flex: 1, backgroundColor: Colors.card, paddingHorizontal: Spacing[6] },
  gateBody: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  globe: {
    width: 120, height: 120, borderRadius: 60, backgroundColor: Colors.primaryLight,
    alignItems: 'center', justifyContent: 'center', marginBottom: Spacing[6],
  },
  globePin: {
    position: 'absolute', top: 2, right: 2, width: 30, height: 30, borderRadius: 15,
    backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: Colors.card,
  },
  gateTitle: {
    fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize['2xl'],
    color: Colors.textPrimary, marginBottom: Spacing[2], textAlign: 'center',
  },
  gateCopy: {
    fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.base,
    color: Colors.textSecondary, textAlign: 'center', lineHeight: 22, maxWidth: 300,
  },
  gateFooter: { gap: Spacing[3] },
  finePrint: {
    fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.xs,
    color: Colors.textTertiary, textAlign: 'center', lineHeight: 17,
    paddingHorizontal: Spacing[4], marginBottom: Spacing[1],
  },
  finePrintLink: { color: Colors.textSecondary, textDecorationLine: 'underline' },
  skipBtn: { alignItems: 'center', paddingVertical: Spacing[2] },
  skipText: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },

  // ── Map overlays ──
  searchWrap: { position: 'absolute', left: Spacing[5], right: Spacing[5], gap: Spacing[2] },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing[2],
    backgroundColor: Colors.card, borderRadius: BorderRadius.full, height: 48,
    paddingHorizontal: Spacing[4],
    shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12, shadowRadius: 12, elevation: 6,
  },
  searchInput: { flex: 1, fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  countPill: {
    alignSelf: 'center', backgroundColor: Colors.card, borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing[3], paddingVertical: Spacing[1.5],
    shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1, shadowRadius: 8, elevation: 4,
  },
  countText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: Colors.textSecondary },

  pin: {
    backgroundColor: Colors.textPrimary, borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing[2.5], paddingVertical: Spacing[1.5],
    borderWidth: 2, borderColor: Colors.white,
    shadowColor: Colors.black, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25, shadowRadius: 4, elevation: 4,
  },
  pinSelected: { backgroundColor: Colors.primary, transform: [{ scale: 1.12 }] },
  pinText: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.xs, color: Colors.white },

  fab: {
    position: 'absolute', right: Spacing[5], width: 48, height: 48, borderRadius: 24,
    backgroundColor: Colors.card, alignItems: 'center', justifyContent: 'center',
    shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15, shadowRadius: 10, elevation: 6,
  },

  card: {
    position: 'absolute', left: Spacing[5], right: Spacing[5],
    flexDirection: 'row', alignItems: 'center', gap: Spacing[3],
    backgroundColor: Colors.card, borderRadius: BorderRadius['2xl'], padding: Spacing[3],
    shadowColor: Colors.textPrimary, shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16, shadowRadius: 20, elevation: 8,
  },
  cardImage: { width: 84, height: 84, borderRadius: BorderRadius.xl, backgroundColor: Colors.interactive },
  cardBody: { flex: 1, gap: 3 },
  cardName: { fontFamily: Typography.Fonts.bodyBold, fontSize: Typography.fontSize.base, color: Colors.textPrimary },
  cardMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardAddress: { fontFamily: Typography.Fonts.bodyRegular, fontSize: Typography.fontSize.sm, color: Colors.textSecondary, flex: 1 },
  cardMeta: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.sm, color: Colors.textSecondary },
  cardPrice: { fontFamily: Typography.Fonts.displayBold, fontSize: Typography.fontSize.base, color: Colors.primary, marginLeft: 'auto' },
  cardPriceUnit: { fontFamily: Typography.Fonts.bodyMedium, fontSize: Typography.fontSize.xs, color: Colors.textSecondary },
  cardChevron: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.primaryLight,
    alignItems: 'center', justifyContent: 'center',
  },
});
