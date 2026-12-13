// components/map/DeliveryMap.tsx
import AddressPill from "@/components/map/AddressPill";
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

const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";
const ZOOM_LEVEL = 14;

// Shape that AddressPill expects — NOT the Redux shape.
export type MapAddress = {
  id: string;
  label: string;
  line1: string;
  city: string;
  line: string;
  lat: number;
  lng: number;
  country: string;
  region: string;
};

type Props = {
  address: MapAddress;
  height?: number;
  onAddressPress: () => void; // ← the prop CartScreen needs
};

export default function DeliveryMap({
  address,
  height = 150,
  onAddressPress,
}: Props) {
  const cameraRef = useRef<CameraRef>(null);
  const [mapReady, setMapReady] = useState(false);

  const recenter = () =>
    cameraRef.current?.easeTo({
      center: [address.lng, address.lat],
      zoom: ZOOM_LEVEL,
      duration: 500,
    });

  return (
    <View style={styles.root}>
      <AddressPill address={address} onPress={onAddressPress} />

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
              center: [address.lng, address.lat],
              zoom: ZOOM_LEVEL,
            }}
          />
          {mapReady && (
            <Marker lngLat={[address.lng, address.lat]}>
              <View style={styles.markerWrap}>
                <View style={styles.markerPulse} />
                <View style={styles.markerPin}>
                  <Ionicons name="restaurant" size={16} color="#fff" />
                </View>
              </View>
            </Marker>
          )}
        </Map>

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
  );
}

const styles = StyleSheet.create({
  root: { width: "100%", gap: 10 },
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
