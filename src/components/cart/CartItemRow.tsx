import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import {
  lineTotalMinor,
  MAX_QTY,
  MIN_QTY,
  type CartLine,
} from "@/store/slices/cartSlice";
import { formatPrice } from "@/store/slices/menuSlice";
import { Ionicons } from "@expo/vector-icons";
import { Image, StyleSheet, TouchableOpacity, View } from "react-native";
import QuantityStepper from "./QuantityStepper";

const PLACEHOLDER = {
  uri: "https://via.placeholder.com/150/E6E8F0/9CA3AF?text=%20",
};

type Props = {
  line: CartLine;
  onPress?: () => void;
  onRemove: () => void;
  onQuantityChange: (next: number) => void;
};

export default function CartItemRow({
  line,
  onPress,
  onRemove,
  onQuantityChange,
}: Props) {
  const extrasLabel = line.modifiers.map((m) => m.name).join(", ");

  return (
    <View className="mt-3 mb-3 flex flex-row items-center gap-3">
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={onPress}
        style={styles.imageWrap}
        accessibilityRole="button"
        accessibilityLabel={`View ${line.name}`}
      >
        <Image
          source={line.imageUrl ? { uri: line.imageUrl } : PLACEHOLDER}
          resizeMode="cover"
          style={styles.image}
        />
      </TouchableOpacity>

      <View style={styles.body}>
        <AppText size="label" numberOfLines={2}>
          {line.name}
        </AppText>
        {extrasLabel ? (
          <AppText
            size="label"
            numberOfLines={1}
            style={{ color: COLORS.textMuted }}
          >
            + {extrasLabel}
          </AppText>
        ) : null}
        <AppText size="label" style={{ color: COLORS.primary }}>
          {formatPrice(lineTotalMinor(line))}
        </AppText>
      </View>

      <View className="flex flex-row items-center gap-2">
        <QuantityStepper
          value={line.quantity}
          onChange={onQuantityChange}
          size="sm"
          min={MIN_QTY}
          max={MAX_QTY}
        />
        <TouchableOpacity
          onPress={onRemove}
          hitSlop={8}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={`Remove ${line.name}`}
          style={styles.removeBtn}
        >
          <Ionicons name="trash-outline" size={18} color={COLORS.textMuted} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  imageWrap: {
    width: 50,
    height: 50,
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: COLORS.pill ?? "#F3F4F6",
  },
  image: { width: "100%", height: "100%" },
  body: { flex: 1, gap: 2 },
  removeBtn: { padding: 2 },
});
