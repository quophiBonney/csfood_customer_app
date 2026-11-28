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
    <View className="mt-3 mb-3 flex flex-row justify-between items-center gap-3">
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={onPress}
        className="h-auto w-auto rounded-lg"
        style={styles.imageWrap}
      >
        <Image source={item.image} resizeMode="cover" style={styles.image} />
      </TouchableOpacity>

      <View className="flex flex-col items-center">
        <AppText size="bonney" numberOfLines={2}>
          {item.name}
        </AppText>
        <AppText size="label" style={{ color: COLORS.primary }}>
          GHS {lineTotal.toFixed(2)}
        </AppText>
      </View>
      <View className="flex flex-row items-center">
        <View>
          <QuantityStepper
            value={item.quantity}
            onChange={onQuantityChange}
            size="sm"
            min={1}
            max={99}
          />
        </View>
        <View>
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
    width: 50,
    height: 50,
    borderRadius: 10,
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
  price: { color: COLORS.text },
});
