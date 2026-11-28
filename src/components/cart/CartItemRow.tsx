import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import {
  Image,
  ImageSourcePropType,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import QuantityStepper from "./QuantityStepper";

export type CartOption = { label: string; price: number };

export type CartItem = {
  id: string;
  name: string;
  image: ImageSourcePropType;
  basePrice: number;
  quantity: number;
  options?: CartOption[];
  note?: string;
};

type Props = {
  item: CartItem;
  onPress?: () => void;
  onRemove: () => void;
  onQuantityChange: (next: number) => void;
};

export default function CartItemRow({
  item,
  onPress,
  onRemove,
  onQuantityChange,
}: Props) {
  const optionsTotal = (item.options ?? []).reduce((s, o) => s + o.price, 0);
  const lineTotal = (item.basePrice + optionsTotal) * item.quantity;

  return (
    <View style={styles.row}>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={onPress}
        style={styles.imageWrap}
      >
        <Image source={item.image} resizeMode="cover" style={styles.image} />
      </TouchableOpacity>

      <View style={styles.body}>
        <View style={styles.topRow}>
          <AppText size="bonney" numberOfLines={1} style={styles.name}>
            {item.name}
          </AppText>

          <TouchableOpacity
            onPress={onRemove}
            hitSlop={8}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${item.name}`}
            style={styles.removeBtn}
          >
            <Ionicons name="trash-outline" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        </View>

        {item.options?.length ? (
          <AppText size="label" style={styles.options} numberOfLines={2}>
            {item.options.map((o) => o.label).join(" · ")}
          </AppText>
        ) : null}

        {item.note ? (
          <AppText size="label" style={styles.note} numberOfLines={1}>
            “{item.note}”
          </AppText>
        ) : null}

        <View style={styles.bottomRow}>
          <AppText size="bonney" style={styles.price}>
            GHS {lineTotal.toFixed(2)}
          </AppText>
          <QuantityStepper
            value={item.quantity}
            onChange={onQuantityChange}
            size="sm"
            min={1}
            max={99}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 12,
    paddingVertical: 14,
  },
  imageWrap: {
    width: 72,
    height: 72,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: COLORS.pill ?? "#F3F4F6",
  },
  image: { width: "100%", height: "100%" },
  body: { flex: 1, justifyContent: "space-between" },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  name: { flex: 1, color: COLORS.text },
  removeBtn: { padding: 2 },
  options: { color: COLORS.textMuted, marginTop: 2 },
  note: { color: COLORS.textMuted, fontStyle: "italic", marginTop: 2 },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
  },
  price: { color: COLORS.text },
});
