import { useActiveTiers } from "@/hooks/useActiveTiers";
import type { LoyaltyTier } from "@/store/slices/loyaltySlice";
import { useEffect, useState } from "react";
import { ActivityIndicator } from "react-native";
import Sheet from "./Sheet";
import TierOption from "./TierOption";
import { PALETTE } from "./theme";
import { Button } from "./ui";

type Props = {
  visible: boolean;
  kind: "upgrade" | "renewal";
  currentTierId: string | null;
  onClose: () => void;
  onContinue: (tier: LoyaltyTier) => void;
};

export default function TierPickerSheet({
  visible,
  kind,
  currentTierId,
  onClose,
  onContinue,
}: Props) {
  const { tiers, loading } = useActiveTiers(visible);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (visible) setSelectedId(kind === "renewal" ? currentTierId : null);
  }, [visible, kind, currentTierId]);

  const selected = tiers.find((t) => t._id === selectedId) ?? null;

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={kind === "upgrade" ? "Upgrade your tier" : "Renew your card"}
      subtitle={
        kind === "upgrade"
          ? "Pick a tier with a bigger discount."
          : "Keep your current tier or switch to another."
      }
      footer={
        <Button
          label={
            selected ? `Continue with ${selected.displayName}` : "Select a tier"
          }
          icon={selected ? "arrow-forward" : undefined}
          disabled={!selected}
          onPress={() => selected && onContinue(selected)}
        />
      }
    >
      {loading && tiers.length === 0 ? (
        <ActivityIndicator
          color={PALETTE.primary}
          style={{ paddingVertical: 32 }}
        />
      ) : (
        tiers.map((t) => {
          const isCurrent = t._id === currentTierId;
          return (
            <TierOption
              key={t._id}
              tier={t}
              current={isCurrent}
              selected={t._id === selectedId}
              disabled={kind === "upgrade" && isCurrent}
              onPress={() => setSelectedId(t._id)}
            />
          );
        })
      )}
    </Sheet>
  );
}
