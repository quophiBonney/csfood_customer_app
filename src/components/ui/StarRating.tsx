import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Pressable } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from "react-native-reanimated";

const STARS = [1, 2, 3, 4, 5];

function Star({
  active,
  onPress,
  index,
}: {
  active: boolean;
  onPress: () => void;
  index: number;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        scale.value = withSequence(
          withSpring(1.35, { damping: 8, stiffness: 260 }),
          withSpring(1, { damping: 12 }),
        );
        onPress();
      }}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={`Rate ${index} star${index > 1 ? "s" : ""}`}
    >
      <Animated.View style={animStyle}>
        <Ionicons
          name={active ? "star" : "star-outline"}
          size={30}
          color={active ? "#F59E0B" : "#D1D5DB"}
        />
      </Animated.View>
    </Pressable>
  );
}

export function StarRating({
  value,
  onChange,
}: {
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <>
      {STARS.map((n) => (
        <Star
          key={n}
          index={n}
          active={n <= value}
          onPress={() => onChange(n)}
        />
      ))}
    </>
  );
}
