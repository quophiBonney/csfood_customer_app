import { useAppDispatch, useAppSelector } from "@/store";
import {
  addCustomerAddress,
  fetchCustomerProfile,
  removeCustomerAddress,
} from "@/store/slices/authSlice";
import type { DeliveryAddress } from "@/store/slices/deliverySlice";
import { setSelectedDeliveryAddress } from "@/store/slices/deliverySlice";
import * as Location from "expo-location";
import * as SecureStore from "expo-secure-store";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert } from "react-native";

export type Address = {
  _id: string;
  label: string;
  details: string;
  latitude: number | string;
  longitude: number | string;
  createdAt?: string;
  updatedAt?: string;
} & DeliveryAddress;

const KEY_PREFIX = "selected_delivery_address_id";
const getStorageKey = (userId: string) =>
  `${KEY_PREFIX}.${userId.replace(/[^\w.-]/g, "_")}`;

async function readStoredId(key: string): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function writeStoredId(key: string, id: string | null) {
  try {
    if (id) await SecureStore.setItemAsync(key, id);
    else await SecureStore.deleteItemAsync(key);
  } catch {
    /* best-effort */
  }
}

const normalize = (v?: string) =>
  (v || "").toLowerCase().replace(/\s+/g, " ").trim();
const num = (v: number | string) => {
  const n = typeof v === "string" ? Number(v) : v;
  return Number.isFinite(n) ? n : NaN;
};

function isSameAddress(a: Address, b: Address) {
  const [latA, lngA, latB, lngB] = [
    num(a.latitude),
    num(a.longitude),
    num(b.latitude),
    num(b.longitude),
  ];
  const coords =
    [latA, lngA, latB, lngB].every(Number.isFinite) &&
    Math.abs(latA - latB) < 0.00005 &&
    Math.abs(lngA - lngB) < 0.00005;
  const text =
    normalize(a.label) === normalize(b.label) &&
    normalize(a.details) === normalize(b.details);
  return coords || text;
}

const errMessage = (err: any, fallback: string) =>
  typeof err === "string" ? err : err?.message || fallback;

export function useDeliveryAddress() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const customerAddresses = useAppSelector((s) => s.auth.customer?.addresses);

  const [sheetVisible, setSheetVisible] = useState(false);
  const [locating, setLocating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Address | null>(null);
  const [ready, setReady] = useState(false);

  const storedIdRef = useRef<string | null>(null);
  const pendingRef = useRef<Address | null>(null);

  const storageKey = user?.id ? getStorageKey(user.id) : null;

  const saved = useMemo<Address[]>(
    () =>
      Array.isArray(customerAddresses)
        ? (customerAddresses as unknown as Address[])
        : [],
    [customerAddresses],
  );

  const applySelection = useCallback(
    (address: Address | null) => {
      setSelected(address);
      dispatch(setSelectedDeliveryAddress(address));
      const id = address?._id ?? null;
      storedIdRef.current = id;
      if (storageKey) writeStoredId(storageKey, id);
    },
    [dispatch, storageKey],
  );

  /* Bootstrap: read the stored id, load the customer profile (has addresses) */
  useEffect(() => {
    if (!storageKey) {
      setReady(false);
      setSelected(null);
      storedIdRef.current = null;
      pendingRef.current = null;
      return;
    }
    let cancelled = false;
    (async () => {
      setReady(false);
      const storedId = await readStoredId(storageKey);
      if (cancelled) return;
      storedIdRef.current = storedId;
      try {
        await dispatch(fetchCustomerProfile()).unwrap();
      } catch {
        /* ignore */
      }
      if (cancelled) return;
      if (!storedId) setSheetVisible(true);
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [storageKey, dispatch]);

  /* Keep the selection in sync with the saved list */
  useEffect(() => {
    if (!ready) return;

    if (pendingRef.current) {
      const match = saved.find((a) => isSameAddress(a, pendingRef.current!));
      if (match) {
        pendingRef.current = null;
        applySelection(match);
        setSheetVisible(false);
        return;
      }
    }

    if (selected) {
      const fresh = saved.find((a) => a._id === selected._id);
      if (fresh) {
        if (fresh !== selected) {
          setSelected(fresh);
          dispatch(setSelectedDeliveryAddress(fresh));
        }
        return;
      }
    }

    const restored =
      saved.find((a) => a._id === storedIdRef.current) ?? saved[0] ?? null;
    applySelection(restored);
  }, [ready, saved, selected, applySelection, dispatch]);

  /* Nothing saved → prompt */
  useEffect(() => {
    if (ready && saved.length === 0) setSheetVisible(true);
  }, [ready, saved.length]);

  const useCurrentLocation = useCallback(async () => {
    try {
      setLocating(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Location permission needed",
          "Please allow location access so we can save your delivery address.",
        );
        return;
      }
      const { coords } = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const { latitude, longitude } = coords;
      const place = (
        await Location.reverseGeocodeAsync({ latitude, longitude })
      )[0];

      const label =
        place?.name || place?.district || place?.city || "Current Location";
      const details = [place?.street, place?.city, place?.region]
        .filter(Boolean)
        .join(", ");

      const newAddress = {
        _id: "",
        label,
        details,
        latitude,
        longitude,
      } as Address;

      const existing = saved.find((a) => isSameAddress(a, newAddress));
      if (existing) {
        applySelection(existing);
        setSheetVisible(false);
        Alert.alert("Location already saved", "This address already exists.");
        return;
      }

      // The sync effect selects it once it appears in the customer's addresses.
      pendingRef.current = newAddress;
      await dispatch(
        addCustomerAddress({ label, details, latitude, longitude }),
      ).unwrap();
    } catch (err: any) {
      pendingRef.current = null;
      Alert.alert("Location Error", errMessage(err, "Unable to save location"));
    } finally {
      setLocating(false);
    }
  }, [applySelection, dispatch, saved]);

  const selectAddress = useCallback(
    (address: Address) => {
      applySelection(address);
      setSheetVisible(false);
    },
    [applySelection],
  );

  const removeAddress = useCallback(
    (addressId: string) => {
      Alert.alert("Remove address", "Do you want to delete this address?", [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              setDeletingId(addressId);
              if (storedIdRef.current === addressId) storedIdRef.current = null;
              await dispatch(removeCustomerAddress({ addressId })).unwrap();
            } catch (err: any) {
              Alert.alert(
                "Delete Error",
                errMessage(err, "Unable to remove address"),
              );
            } finally {
              setDeletingId(null);
            }
          },
        },
      ]);
    },
    [dispatch],
  );

  return {
    saved,
    selected,
    sheetVisible,
    locating,
    deletingId,
    openSheet: () => setSheetVisible(true),
    closeSheet: () => setSheetVisible(false),
    selectAddress,
    removeAddress,
    useCurrentLocation,
  };
}
