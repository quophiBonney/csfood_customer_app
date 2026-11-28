// components/map/DeliveryMap.tsx
import AddressPill from "@/components/map/AddressPill";
import AddressSheet from "@/components/map/AddressSheet";
import type { DeliveryAddress } from "@/components/map/types";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import {
  Camera,
  Map,
  Marker,
  type CameraRef,
} from "@maplibre/maplibre-react-native";
import { useRef, useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";

// Free, no API key. Alternatives: /styles/bright and /styles/positron.
// For production, consider your own provider (Stadia, MapTiler) for reliability.
const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";

const DEFAULT_ADDRESSES: DeliveryAddress[] = [
  {
    id: "home",
    label: "Home",
    line: "12 Ring Road, Accra",
    lat: 5.56,
    lng: -0.2057,
    icon: "home",
  },
  {
    id: "work",
    label: "Work",
    line: "Osu Oxford St, Accra",
    lat: 5.556,
    lng: -0.182,
    icon: "briefcase",
  },
];

const ZOOM_LEVEL = 14;

type Props = {
  addresses?: DeliveryAddress[];
  initialAddressId?: string;
  /** Height of the map area (pill sits above it, outside this). */
  height?: number;
  onAddressChange?: (address: DeliveryAddress) => void;
  onUseCurrentLocation?: () => void;
  onAddNew?: () => void;
};

export default function DeliveryMap({
  addresses = DEFAULT_ADDRESSES,
  initialAddressId = "home",
  height = 150,
  onAddressChange,
  onUseCurrentLocation,
  onAddNew,
}: Props) {
  const cameraRef = useRef<CameraRef>(null);
  const sheetRef = useRef<any>(null);

  const [selected, setSelected] = useState<DeliveryAddress>(
    () => addresses.find((a) => a.id === initialAddressId) ?? addresses[0],
  );
  const [mapReady, setMapReady] = useState(false);

  const openSheet = () => sheetRef.current?.snapToIndex(0);

  const animateTo = (address: DeliveryAddress) => {
    cameraRef.current?.easeTo({
      center: [address.lng, address.lat],
      zoom: ZOOM_LEVEL,
      duration: 500,
    });
  };

  const handleSelect = (address: DeliveryAddress) => {
    setSelected(address);
    animateTo(address);
    onAddressChange?.(address);
    sheetRef.current?.close();
  };

  const handleUseCurrentLocation = () => {
    sheetRef.current?.close();
    onUseCurrentLocation?.();
  };

  const handleAddNew = () => {
    sheetRef.current?.close();
    onAddNew?.();
  };

  const recenter = () => animateTo(selected);

  return (
    <>
      <View style={styles.root}>
        {/* Pill sits in normal flow — above the map */}
        <AddressPill address={selected} onPress={openSheet} />

        {/* Map fills its own block below the pill */}
        <View style={[styles.mapWrap, { height }]}>
          <Map
            style={{ flex: 1 }}
            mapStyle={MAP_STYLE}
            androidView="texture"
            logo={false}
            attribution={false}
            onDidFinishLoadingMap={() => setMapReady(true)}
          >
            <Camera
              ref={cameraRef}
              initialViewState={{
                center: [selected.lng, selected.lat],
                zoom: ZOOM_LEVEL,
              }}
            />

            {mapReady && (
              <Marker lngLat={[selected.lng, selected.lat]}>
                <View style={styles.markerWrap}>
                  <View style={styles.markerPulse} />
                  <View style={styles.markerPin}>
                    <Ionicons name="restaurant" size={16} color="#fff" />
                  </View>
                </View>
              </Marker>
            )}
          </Map>

          {/* Recenter FAB floats over the map only */}
          <TouchableOpacity
            style={styles.fab}
            onPress={recenter}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Recenter map on delivery address"
          >
            <Ionicons name="locate" size={22} color={COLORS.primary} />
          </TouchableOpacity>
        </View>
      </View>

      {/*
        AddressSheet is rendered as a sibling (outside root) so its
        absolute/backdrop layers aren't clipped by the map's overflow: hidden.
      */}
      <AddressSheet
        ref={sheetRef}
        addresses={addresses}
        selectedId={selected.id}
        onSelect={handleSelect}
        onUseCurrentLocation={handleUseCurrentLocation}
        onAddNew={handleAddNew}
      />
    </>
  );
}

const styles = StyleSheet.create({
  root: {
    width: "100%",
    gap: 10,
  },
  mapWrap: {
    width: "100%",
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#E5E7EB",
  },
  markerWrap: {
    width: 60,
    height: 60,
    alignItems: "center",
    justifyContent: "center",
  },
  markerPulse: {
    position: "absolute",
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "rgba(240,90,40,0.25)",
  },
  markerPin: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 5,
  },
  fab: {
    position: "absolute",
    right: 12,
    bottom: 12,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
});
