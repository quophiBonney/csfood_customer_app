import { api } from "@/services/api";
import type { ApplicationCheckout } from "@/store/slices/loyaltySlice";
import { Platform } from "react-native";

/** Where the loyalty router is mounted on the backend. */
const LOYALTY = "/loyalty/cards";

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

/** POST /loyalty/cards/device. The schema is strict: only these three keys. */
export async function attachDeviceToCard(cardId: string, publicKeyPem: string) {
  await api.post(`${LOYALTY}/device`, {
    cardId,
    publicKeyPem,
    deviceLabel: Platform.OS === "ios" ? "iPhone" : "Android",
  });
}

/** Free tiers issue the card immediately; find its id. */
export async function resolveIssuedCardId(app: ApplicationCheckout) {
  const fromApp = await api
    .get(`${LOYALTY}/applications/${app.applicationId}`)
    .then((r) => r.data?.data ?? r.data)
    .catch(() => null);

  const candidates = [
    fromApp?.cardId?._id,
    fromApp?.cardId,
    fromApp?.cardSnapshot?._id,
    app.cardSnapshot?._id,
  ];

  // Fallback: the caller's active card (getMyCard returns it as `id`).
  if (!candidates.some((c) => OBJECT_ID.test(String(c ?? "")))) {
    const mine = await api
      .get(`${LOYALTY}/card/mine`)
      .then((r) => r.data?.data ?? r.data)
      .catch(() => null);
    candidates.push(mine?.id, mine?._id);
  }

  const id = candidates
    .map((c) => String(c ?? ""))
    .find((c) => OBJECT_ID.test(c));
  if (!id) {
    throw new Error(
      "Card issued but no card id returned. Please refresh your card from the home screen.",
    );
  }
  return id;
}
