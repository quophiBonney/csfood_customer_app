import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, View } from "react-native";
export default function HomeHeader() {
  const router = useRouter();
  const goToCart = () => {
    router.push("/(tabs)/cart");
  };
  return (
    <View className="bg-slate-100 flex-row justify-between items-center pt-10 px-4 py-6">
      <View className="bg-white p-3 rounded-full">
        <Pressable>
          <Ionicons name="search" size={20} className="font-bold" />
        </Pressable>
      </View>
      <View className="flex flex-row gap-2 p-3 rounded-full">
        <View>
          <Ionicons
            color={COLORS.primary}
            name="location-sharp"
            size={20}
            className="font-bold"
          />
        </View>
        <View>
          <AppText size="label">Accra - Ghana</AppText>
        </View>
        <View>
          <Ionicons
            color={COLORS.primary}
            name="chevron-down"
            size={20}
            className="font-bold"
          />
        </View>
      </View>
      <View className="bg-white p-3 rounded-full">
        <Pressable onPress={goToCart}>
          <Ionicons name="cart-outline" size={20} className="font-bold" />
        </Pressable>
      </View>
    </View>
  );
}
