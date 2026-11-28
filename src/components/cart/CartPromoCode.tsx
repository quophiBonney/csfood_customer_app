import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { StyleSheet, TextInput, TouchableOpacity, View } from "react-native";

type Props = {
  onApply: (code: string) => void | Promise<void>;
  appliedCode?: string;
  onRemove?: () => void;
};

export default function CartPromoCode({
  onApply,
  appliedCode,
  onRemove,
}: Props) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  if (appliedCode) {
    return (
      <View style={[styles.wrap, styles.appliedWrap]}>
        <Ionicons name="pricetag" size={18} color="#16A34A" />
        <AppText size="body" style={{ flex: 1, color: "#16A34A" }}>
          {appliedCode} applied
        </AppText>
        <TouchableOpacity onPress={onRemove} hitSlop={8} activeOpacity={0.7}>
          <Ionicons name="close" size={18} color={COLORS.textMuted} />
        </TouchableOpacity>
      </View>
    );
  }

  const apply = async () => {
    const trimmed = code.trim();
    if (!trimmed || busy) return;
    try {
      setBusy(true);
      await onApply(trimmed);
      setCode("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.wrap}>
      <Ionicons name="pricetag-outline" size={18} color={COLORS.primary} />
      <TextInput
        value={code}
        onChangeText={setCode}
        placeholder="Promo code"
        placeholderTextColor="#9CA3AF"
        autoCapitalize="characters"
        autoCorrect={false}
        style={styles.input}
        onSubmitEditing={apply}
        returnKeyType="done"
      />
      <TouchableOpacity
        onPress={apply}
        disabled={!code.trim() || busy}
        style={[styles.applyBtn, (!code.trim() || busy) && { opacity: 0.5 }]}
        activeOpacity={0.85}
      >
        <AppText size="label" style={{ color: COLORS.primary }}>
          Apply
        </AppText>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 50,
    backgroundColor: "#fff",
  },
  appliedWrap: {
    borderColor: "#BBF7D0",
    backgroundColor: "#F0FDF4",
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
    paddingVertical: 0,
  },
  applyBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
});
