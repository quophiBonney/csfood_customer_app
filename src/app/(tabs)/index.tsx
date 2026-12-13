import { useRouter } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";

import ActualCategories from "@/components/categories/ActualCategories";
import Categories from "@/components/home/Categories";
import HomeBanner from "@/components/home/homeBanner";
import HomeHeader from "@/components/home/homeHeader";
import LocationSheet from "@/components/location/LocationSheet";
import { COLORS } from "@/constants/colors";
import { useDeliveryAddress } from "@/hooks/useDeliveryAddress";

export default function HomeScreen() {
  const router = useRouter();

  const { sheetProps } = useDeliveryAddress({ autoPrompt: true });

  return (
    <View style={styles.screen}>
      <HomeHeader />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        bounces
      >
        <HomeBanner />
        <Categories
          onSeeAllPress={() => router.push("/(screens)/categories")}
        />
        <ActualCategories categoryName="Pizza" />
        <ActualCategories categoryName="Shawarma" />
        <ActualCategories categoryName="Banku" />
        <ActualCategories categoryName="Fried Rice" />
        <ActualCategories categoryName="Fufu" />
        <ActualCategories categoryName="Rice ball" />
      </ScrollView>

      <LocationSheet {...sheetProps} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.white },
  scroll: { flex: 1 },
  content: { gap: 20, paddingTop: 8, paddingBottom: 120 },
});
