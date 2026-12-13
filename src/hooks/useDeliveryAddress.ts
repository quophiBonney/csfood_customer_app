import * as Location from "expo-location";
import * as SecureStore from "expo-secure-store";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert } from "react-native";
import { useDispatch, useSelector } from "react-redux";

import { AppDispatch, RootState } from "@/store";
import {
  getUserAddress,
  removeUserAddress,
  saveUserAddress,
} from "@/store/slices/authSlice";
import type { DeliveryAddress } from "@/store/slices/deliverySlice";
import { setSelectedDeliveryAddress } from "@/store/slices/deliverySlice";

export type Address = {
  _id: string;
  label?: string;
  line1: string;
  line2?: string;
  city: string;
  region?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  isDefault?: boolean;
  details?: string;
} & DeliveryAddress;

const SELECTED_ADDRESS_KEY_PREFIX = "selected_delivery_address_id";

function getStorageKey(userId: string) {
  return `${SELECTED_ADDRESS_KEY_PREFIX}.${userId.replace(/[^\w.-]/g, "_")}`;
}

async function readStoredAddressId(key: string): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function writeStoredAddressId(key: string, addressId: string | null) {
  try {
    if (addressId) {
      await SecureStore.setItemAsync(key, addressId);
    } else {
      await SecureStore.deleteItemAsync(key);
    }
  } catch {
    // Persistence is best-effort; the app still works without it.
  }
}

function normalizeText(value?: string) {
  return (value || "").toLowerCase().replace(/\s+/g, " ").trim();
}

function toNumber(value: number | string) {
  const num = typeof value === "string" ? Number(value) : value;
  return Number.isFinite(num) ? num : NaN;
}

function isSameAddress(a: Address, b: Address) {
  const latA = toNumber(a.latitude);
  const lngA = toNumber(a.longitude);
  const latB = toNumber(b.latitude);
  const lngB = toNumber(b.longitude);

  const coordsMatch =
    Number.isFinite(latA) &&
    Number.isFinite(lngA) &&
    Number.isFinite(latB) &&
    Number.isFinite(lngB) &&
    Math.abs(latA - latB) < 0.00005 &&
    Math.abs(lngA - lngB) < 0.00005;

  const labelMatch =
    normalizeText(a.label) === normalizeText(b.label) &&
    normalizeText(a.line1) === normalizeText(b.line1) &&
    normalizeText(a.city) === normalizeText(b.city);

  return coordsMatch || labelMatch;
}

type Options = {
  autoPrompt?: boolean;
};

export function useDeliveryAddress({ autoPrompt = false }: Options = {}) {
  const dispatch = useDispatch<AppDispatch>();

  const { user, addresses } = useSelector((state: RootState) => state.auth);

  const [locationSheetVisible, setLocationSheetVisible] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [deletingAddressId, setDeletingAddressId] = useState<string | null>(
    null,
  );
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);

  // `ready` = stored selection has been read AND saved addresses have loaded.
  const [ready, setReady] = useState(false);

  // Holds the last persisted address id (read on launch, updated on change).
  const storedAddressIdRef = useRef<string | null>(null);

  // Holds a freshly detected address until it shows up in the saved list.
  const pendingNewAddressRef = useRef<Address | null>(null);

  const userId: string | null = user
    ? String((user as any)._id ?? (user as any).id ?? "user")
    : null;
  const storageKey = userId ? getStorageKey(userId) : null;

  // Memoised so effects depending on it don't re-run on every render.
  const savedAddresses = useMemo<Address[]>(
    () => (Array.isArray(addresses) ? (addresses as Address[]) : []),
    [addresses],
  );

  /* ------------------------------ Selection core ----------------------------- */

  const applySelection = useCallback(
    (address: Address | null) => {
      setSelectedAddress(address);
      dispatch(setSelectedDeliveryAddress(address));

      const addressId = address?._id ?? null;
      storedAddressIdRef.current = addressId;

      if (storageKey) {
        writeStoredAddressId(storageKey, addressId);
      }
    },
    [dispatch, storageKey],
  );

  /* ------------------------------- Data loading ------------------------------ */

  useEffect(() => {
    if (!storageKey) {
      setReady(false);
      setSelectedAddress(null);
      storedAddressIdRef.current = null;
      pendingNewAddressRef.current = null;
      return;
    }

    let cancelled = false;

    const bootstrap = async () => {
      setReady(false);

      const storedId = await readStoredAddressId(storageKey);
      if (cancelled) return;
      storedAddressIdRef.current = storedId;

      try {
        await dispatch(getUserAddress()).unwrap();
      } catch {
        // ignore fetch error here
      }
      if (cancelled) return;

      if (!storedId && autoPrompt) {
        setLocationSheetVisible(true);
      }

      setReady(true);
    };

    bootstrap();

    return () => {
      cancelled = true;
    };
  }, [storageKey, dispatch, autoPrompt]);

  // Keep the selection in sync with the saved list.
  useEffect(() => {
    if (!ready) return;

    if (pendingNewAddressRef.current) {
      const match = savedAddresses.find((address) =>
        isSameAddress(address, pendingNewAddressRef.current as Address),
      );

      if (match) {
        pendingNewAddressRef.current = null;
        applySelection(match);
        setLocationSheetVisible(false);
        return;
      }
    }

    if (selectedAddress) {
      const fresh = savedAddresses.find(
        (address) => address._id === selectedAddress._id,
      );

      if (fresh) {
        if (fresh !== selectedAddress) {
          setSelectedAddress(fresh);
          dispatch(setSelectedDeliveryAddress(fresh));
        }
        return;
      }
    }

    // Restore the persisted selection, else fall back to the first address.
    const restored =
      savedAddresses.find(
        (address) => address._id === storedAddressIdRef.current,
      ) ??
      savedAddresses[0] ??
      null;

    applySelection(restored);
  }, [ready, savedAddresses, selectedAddress, applySelection, dispatch]);

  // Nothing saved yet -> prompt the user to add a location.
  useEffect(() => {
    if (autoPrompt && ready && savedAddresses.length === 0) {
      setLocationSheetVisible(true);
    }
  }, [autoPrompt, ready, savedAddresses.length]);

  const requestAndSaveLocation = useCallback(async () => {
    try {
      setLocationLoading(true);

      const { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") {
        Alert.alert(
          "Location permission needed",
          "Please allow location access so we can save your delivery address.",
        );
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const { latitude, longitude } = position.coords;

      const geo = await Location.reverseGeocodeAsync({ latitude, longitude });
      const place = geo[0];

      // Build the structured fields the validator requires.
      const line1 =
        [place?.street, place?.name].filter(Boolean).join(", ") ||
        "Current location";
      const city =
        place?.city || place?.district || place?.subregion || "Accra";
      const region = place?.region || "";
      const country = place?.isoCountryCode || "GH";

      const label =
        place?.name || place?.district || place?.city || "Current Location";

      // Client-only display string. The backend doesn't store `details`,
      // but keeping it here lets the UI and isSameAddress keep working.
      const details = [line1, city, region].filter(Boolean).join(", ");

      const newAddress: Address = {
        _id: "",
        label,
        line1,
        city,
        region,
        country,
        latitude,
        longitude,
        details,
      };

      // Already saved? Just select it.
      const existingAddress = savedAddresses.find((address) =>
        isSameAddress(address, newAddress),
      );

      if (existingAddress) {
        applySelection(existingAddress);
        setLocationSheetVisible(false);
        Alert.alert("Location already saved", "This address already exists.");
        return;
      }

      // Mark as pending so the sync effect selects it once it is in the list.
      pendingNewAddressRef.current = newAddress;

      await dispatch(
        saveUserAddress({
          label,
          line1,
          city,
          region,
          country,
          latitude,
          longitude,
        }),
      ).unwrap();

      await dispatch(getUserAddress()).unwrap();

      Alert.alert("Success", "Your location has been saved.");
    } catch (err: any) {
      pendingNewAddressRef.current = null;
      Alert.alert("Location Error", err?.message || "Unable to save location");
    } finally {
      setLocationLoading(false);
    }
  }, [applySelection, dispatch, savedAddresses]);

  const handleSelectAddress = useCallback(
    (address: Address) => {
      applySelection(address);
      setLocationSheetVisible(false);
    },
    [applySelection],
  );

  const handleRemoveAddress = useCallback(
    (addressId: string) => {
      Alert.alert("Remove address", "Do you want to delete this address?", [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              setDeletingAddressId(addressId);

              if (storedAddressIdRef.current === addressId) {
                storedAddressIdRef.current = null;
              }

              await dispatch(removeUserAddress({ addressId })).unwrap();
              await dispatch(getUserAddress()).unwrap();
            } catch (err: any) {
              Alert.alert(
                "Delete Error",
                typeof err === "string"
                  ? err
                  : err?.response?.data?.error ||
                      err?.response?.data?.message ||
                      err?.message ||
                      "Unable to remove address",
              );
            } finally {
              setDeletingAddressId(null);
            }
          },
        },
      ]);
    },
    [dispatch],
  );

  const openSheet = useCallback(() => setLocationSheetVisible(true), []);
  const closeSheet = useCallback(() => setLocationSheetVisible(false), []);

  /* ---------------------------------- API ----------------------------------- */

  return {
    selectedAddress,
    savedAddresses,
    openSheet,
    closeSheet,
    // Spread straight onto <LocationSheet {...sheetProps} />
    sheetProps: {
      visible: locationSheetVisible,
      addresses: savedAddresses,
      selectedAddressId: selectedAddress?._id ?? null,
      deletingAddressId,
      loading: locationLoading,
      onClose: closeSheet,
      onSelect: handleSelectAddress,
      onRemove: handleRemoveAddress,
      onAllowLocation: requestAndSaveLocation,
    },
  };
}
