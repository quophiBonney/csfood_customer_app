import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
import { useRouter } from "expo-router";
import {
  FlatList,
  Image,
  ImageSourcePropType,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
export type Category = {
  id: string;
  name: string;
  image: ImageSourcePropType;
};

type CategoriesProps = {
  categories?: Category[];
  onSeeAllPress?: () => void;
  onCategoryPress?: (category: Category) => void;
};

const DEFAULT_CATEGORIES: Category[] = [
  {
    id: "1",
    name: "Food",
    image: {
      uri: "https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=200",
    },
  },
  {
    id: "2",
    name: "Stores",
    image: {
      uri: "https://images.pexels.com/photos/264636/pexels-photo-264636.jpeg?auto=compress&cs=tinysrgb&w=200",
    },
  },
  {
    id: "3",
    name: "Groceries",
    image: {
      uri: "https://images.pexels.com/photos/1435904/pexels-photo-1435904.jpeg?auto=compress&cs=tinysrgb&w=200",
    },
  },
  {
    id: "4",
    name: "Pharmacy",
    image: {
      uri: "https://images.pexels.com/photos/139398/thermometer-headache-pain-pills-139398.jpeg?auto=compress&cs=tinysrgb&w=200",
    },
  },
  {
    id: "5",
    name: "Drinks",
    image: {
      uri: "https://images.pexels.com/photos/338713/pexels-photo-338713.jpeg?auto=compress&cs=tinysrgb&w=200",
    },
  },
];

export default function Categories({
  categories = DEFAULT_CATEGORIES,
  onSeeAllPress,
  onCategoryPress,
}: CategoriesProps) {
  const router = useRouter();
  const handleRedirect = () => {
    router.push("/(screens)/categories");
  };
  return (
    <View style={styles.container}>
      {/* Header */}
      <View className="mt-4 px-4">
        <AppText size="header" style={styles.title}>
          What are you looking for?
        </AppText>
      </View>

      {/* Scrollable pills */}
      <FlatList
        data={categories}
        horizontal
        keyExtractor={(item) => item.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.pill}
            onPress={handleRedirect}
          >
            <View style={styles.column}>
              {/* Grey circle background */}
              <View style={styles.circle}>
                <Image
                  source={item.image}
                  resizeMode="cover"
                  style={styles.pillImage}
                />
              </View>
              <AppText size="label" className="text-center" numberOfLines={1}>
                {item.name}
              </AppText>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",

    marginBottom: 14,
  },
  title: {
    color: COLORS.text,
  },
  seeAll: {
    color: COLORS.textMuted,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingRight: 24,
  },
  separator: {
    width: 20,
  },
  pill: {
    // No fixed height: grows to fit the circle + label
    alignItems: "center",
    justifyContent: "flex-start",
  },
  column: {
    alignItems: "center",
    gap: 4,
  },
  circle: {
    width: 70,
    height: 70,
    borderRadius: 40,
    backgroundColor: "#E6E8F0",
    alignItems: "center",
    justifyContent: "center",
  },
  pillImage: {
    width: 45,
    height: 45,
    borderRadius: 50,
    backgroundColor: "#E4E4E8",
  },
});
