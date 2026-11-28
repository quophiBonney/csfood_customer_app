import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, TextInput, View } from "react-native";

const MAX_LEN = 200;

type Props = {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
};

export default function OrderNotesInput({
  value,
  onChange,
  placeholder = "Notes for the courier (e.g. ring the bell twice)",
}: Props) {
  return (
    <View style={styles.wrap}>
      <Ionicons
        name="chatbubble-ellipses-outline"
        size={18}
        color={COLORS.textMuted}
      />
      <TextInput
        value={value}
        onChangeText={(t) => onChange(t.slice(0, MAX_LEN))}
        placeholder={placeholder}
        placeholderTextColor="#9CA3AF"
        multiline
        maxLength={MAX_LEN}
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: "#fff",
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
    paddingVertical: 0,
    minHeight: 44,
    textAlignVertical: "top",
  },
});
