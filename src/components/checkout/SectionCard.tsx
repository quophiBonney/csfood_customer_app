import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { ReactNode } from "react";
import { StyleSheet, View, ViewStyle } from "react-native";

type Props = {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  style?: ViewStyle;
};

export default function SectionCard({ title, action, children, style }: Props) {
  return (
    <View style={[styles.card, style]}>
      {(title || action) && (
        <View style={styles.header}>
          {title ? (
            <AppText size="bonney" style={styles.title}>
              {title}
            </AppText>
          ) : (
            <View />
          )}
          {action}
        </View>
      )}
      <View>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#F3F4F6",
    padding: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  title: { color: COLORS.text },
});
