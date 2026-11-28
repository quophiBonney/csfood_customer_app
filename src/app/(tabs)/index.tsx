//home screen
import Categories from "@/components/Categories";
import HomeBanner from "@/components/homeBanner";
import HomeHeader from "@/components/homeHeader";
import TopPicks from "@/components/TopPicks";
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
        <TopPicks />
        <TopPicks />
        <TopPicks />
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
    gap: 20, // spacing between banner, categories and top picks
    paddingTop: 8,
    paddingBottom: 120, // keeps the last section clear of the bottom tab bar
  },
});
