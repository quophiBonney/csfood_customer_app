import { StyleSheet, Text, TextProps } from "react-native";

export type AppTextVariant =
  "regular" | "medium" | "semiBold" | "bold" | "extraBold" | "black";

export type AppTextSize =
  | "display"
  | "header"
  | "title"
  | "subtitle"
  | "body"
  | "label"
  | "label2"
  | "bonney"
  | "body2"
  | "caption2"
  | "header2"
  | "caption";

type Props = TextProps & {
  size?: AppTextSize;
  variant?: AppTextVariant;
};

const FONT_FAMILY: Record<AppTextVariant, string> = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semiBold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
  extraBold: "Inter_800ExtraBold",
  black: "Inter_900Black",
};

const SIZE_SCALE: Record<
  AppTextSize,
  { fontSize: number; lineHeight: number; variant: AppTextVariant }
> = {
  display: { fontSize: 36, lineHeight: 44, variant: "extraBold" }, // hero / splash text
  header: { fontSize: 22, lineHeight: 36, variant: "bold" },
  header2: { fontSize: 30, lineHeight: 36, variant: "bold" },
  title: { fontSize: 20, lineHeight: 30, variant: "semiBold" }, // section / card titles
  subtitle: { fontSize: 16, lineHeight: 24, variant: "medium" }, // supporting text under titles
  body: { fontSize: 14, lineHeight: 22, variant: "regular" },
  body2: { fontSize: 14, lineHeight: 22, variant: "bold" },
  label: { fontSize: 13.5, lineHeight: 18, variant: "semiBold" },
  label2: { fontSize: 13.5, lineHeight: 18, variant: "bold" },
  caption: { fontSize: 12, lineHeight: 16, variant: "regular" },
  caption2: { fontSize: 12, lineHeight: 16, variant: "bold" },
  bonney: { fontSize: 16, lineHeight: 16, variant: "bold" },
};

export default function AppText({
  style,
  size = "body",
  variant,
  ...props
}: Props) {
  const { fontSize, lineHeight, variant: defaultVariant } = SIZE_SCALE[size];

  return (
    <Text
      style={[
        styles.text,
        {
          fontSize,
          lineHeight,
          fontFamily: FONT_FAMILY[variant ?? defaultVariant],
        },
        style,
      ]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  text: {
    includeFontPadding: false,
  },
});
