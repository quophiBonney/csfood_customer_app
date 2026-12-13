import { useAppDispatch, useAppSelector } from "@/store";
import {
  fetchTiers,
  selectLoyaltyTiers,
  selectTiersLoading,
} from "@/store/slices/loyaltySlice";
import { useEffect, useMemo } from "react";

/** Loads tiers when `enabled` flips on; returns active ones in display order. */
export function useActiveTiers(enabled: boolean) {
  const dispatch = useAppDispatch();
  const tiers = useAppSelector(selectLoyaltyTiers);
  const loading = useAppSelector(selectTiersLoading);

  useEffect(() => {
    if (enabled) dispatch(fetchTiers());
  }, [enabled, dispatch]);

  const active = useMemo(
    () =>
      (tiers || [])
        .filter((t) => t.isActive !== false)
        .slice()
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    [tiers],
  );

  return { tiers: active, loading };
}
