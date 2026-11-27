import Categories from "@/components/Categories";
import HomeBanner from "@/components/homeBanner";
import HomeHeader from "@/components/homeHeader";
import { useRouter } from "expo-router";

export default function HomeScreen() {
  const router = useRouter();
  return (
    <>
      <HomeHeader />
      <HomeBanner />
      <Categories
        onSeeAllPress={() => router.push("/(screens)/categories")}
        // onCategoryPress={(cat) => router.push(`/(screens)/categories/${cat.id}`)}
      />
    </>
  );
}
