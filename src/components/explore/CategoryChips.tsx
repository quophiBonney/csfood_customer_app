import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { useAppDispatch, useAppSelector } from "@/store";
import { fetchCategories, selectCategories } from "@/store/slices/menuSlice";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";

type Props = {
  selectedId: string | null;
  onSelect: (id: string | null) => void;
};

export default function CategoryChips({ selectedId, onSelect }: Props) {
  const dispatch = useAppDispatch();
  const categories = useAppSelector(selectCategories);
  const status = useAppSelector((s) => s.menu.categoriesStatus);

  useEffect(() => {
    if (status === "idle") dispatch(fetchCategories());
  }, [dispatch, status]);

  const visible = useMemo(
    () => categories.filter((c) => c.isActive !== false),
    [categories],
  );

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.content}
    >
      <Chip
        label="All"
        active={selectedId === null}
        onPress={() => onSelect(null)}
      />

      {visible.map((c) => (
        <Chip
          key={c._id}
          label={c.name}
          imageUrl={c.imageUrl}
          active={selectedId === c._id}
          onPress={() => onSelect(c._id)}
        />
      ))}

      {status === "loading" && visible.length === 0 && (
        <View style={styles.loader}>
          <ActivityIndicator color={COLORS.primary} />
        </View>
      )}
    </ScrollView>
  );
}

function Chip({
  label,
  imageUrl,
  active,
  onPress,
}: {
  label: string;
  imageUrl?: string;
  active: boolean;
  onPress: () => void;
}) {
  const color = active ? "#fff" : COLORS.text;
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      style={[styles.chip, active && styles.chipActive]}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
    >
      {imageUrl ? (
        <Image source={{ uri: imageUrl }} style={styles.chipImage} />
      ) : (
        <Ionicons
          name={label === "All" ? "apps" : "restaurant"}
          size={14}
          color={color}
        />
      )}
      <AppText size="label" style={{ color, fontWeight: "600" }}>
        {label}
      </AppText>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 4,
    alignItems: "center",
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    height: 36,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#fff",
  },
  chipActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary,
  },
  chipImage: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#E6E8F0",
  },
  loader: { paddingHorizontal: 8 },
});
