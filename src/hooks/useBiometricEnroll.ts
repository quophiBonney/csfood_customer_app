import { errText } from "@/components/loyaltycard/theme";
import {
  biometricsAvailable,
  confirmBiometric,
  createDeviceKey,
} from "@/services/deviceBiometrics";
import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useRef, useState } from "react";

export type DeviceKey = { publicKeyPem: string };

const withTimeout = <T>(p: Promise<T>, ms: number, msg: string) =>
  new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(msg)), ms);
    p.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      },
    );
  });

const isAvailable = (r: any) =>
  typeof r === "boolean" ? r : Boolean(r?.available ?? r?.enrolled ?? true);

const haptic = (type: Haptics.NotificationFeedbackType) =>
  Haptics.notificationAsync(type).catch(() => {});

export function useBiometricEnroll(active: boolean) {
  const [available, setAvailable] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [deviceKey, setDeviceKey] = useState<DeviceKey | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busyRef = useRef(false);

  // Fresh state each time the flow opens. The button is never gated on this
  // result; `enroll` re-checks at tap time.
  useEffect(() => {
    if (!active) return;
    setDeviceKey(null);
    setError(null);
    setAvailable(null);
    biometricsAvailable()
      .then((r: any) => setAvailable(isAvailable(r)))
      .catch((e: any) => {
        console.warn("[biometric] availability check failed", e);
        setAvailable(false);
      });
  }, [active]);

  const enroll = useCallback(async () => {
    if (busyRef.current || deviceKey) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      // Re-check now, so a stale or failed earlier check can't block us.
      const ok = isAvailable(
        await withTimeout(
          biometricsAvailable(),
          10_000,
          "Biometric check timed out",
        ),
      );
      setAvailable(ok);
      if (!ok) {
        setError(
          "Biometrics aren't set up on this device. Enable them in system settings, then try again.",
        );
        return;
      }

      const confirmed: any = await withTimeout(
        confirmBiometric("Confirm identity to enroll your card"),
        60_000,
        "Biometric prompt timed out",
      );
      if (!confirmed || confirmed?.success === false) {
        setError("Biometric confirmation was cancelled.");
        return;
      }

      const key: any = await withTimeout(
        createDeviceKey(),
        20_000,
        "Creating the device key timed out",
      );
      const publicKeyPem: string =
        typeof key === "string" ? key : (key?.publicKeyPem ?? key?.key ?? "");
      if (!publicKeyPem) throw new Error("Device key was empty. Try again.");

      haptic(Haptics.NotificationFeedbackType.Success);
      setDeviceKey({ publicKeyPem });
    } catch (e) {
      console.warn("[biometric] enroll failed", e);
      setError(errText(e, "Biometric enrollment failed"));
      haptic(Haptics.NotificationFeedbackType.Error);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [deviceKey]);

  return { available, busy, deviceKey, error, enroll };
}
