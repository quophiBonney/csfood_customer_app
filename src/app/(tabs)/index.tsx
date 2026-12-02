//home screen
import Categories from "@/components/Categories";
import ActualCategories from "@/components/categories/ActualCategories";
import HomeBanner from "@/components/homeBanner";
import HomeHeader from "@/components/homeHeader";
import { COLORS } from "@/constants/colors";
import { useRouter } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";

export default function HomeScreen() {
  const router = useRouter();

  return (
    <View style={styles.screen}>
      {/* Header stays pinned at the top */}
      <HomeHeader />

      {/* Everything below scrolls vertically */}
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
          // onCategoryPress={(cat) => router.push(`/(screens)/categories/${cat.id}`)}
        />
        <ActualCategories categoryName="Pizza" />
        <ActualCategories categoryName="Shawarma" />
        <ActualCategories categoryName="Banku" />
        <ActualCategories categoryName="Fried Rice" />
        <ActualCategories categoryName="Chop Bar" />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  scroll: {
    flex: 1,
  },
  content: {
    gap: 20, // spacing between banner, categories and the category sections
    paddingTop: 8,
    paddingBottom: 120, // keeps the last section clear of the bottom tab bar
  },
});
