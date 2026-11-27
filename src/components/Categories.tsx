import AppText from "@/constants/apptext";
import { COLORS } from "@/constants/colors";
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
  return (
    <View style={styles.container}>
      {/* Header */}
      <View className="mt-10" style={styles.header}>
        <AppText size="title" style={styles.title}>
          Categories
        </AppText>
        <TouchableOpacity activeOpacity={0.7} onPress={onSeeAllPress}>
          <AppText size="label" style={styles.seeAll}>
            See All
          </AppText>
        </TouchableOpacity>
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
            className="bg-slate-200 rounded-full"
            onPress={() => onCategoryPress?.(item)}
          >
            <Image
              source={item.image}
              resizeMode="cover"
              style={styles.pillImage}
            />
            <AppText size="label" style={styles.pillLabel} numberOfLines={1}>
              {item.name}
            </AppText>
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
    paddingHorizontal: 16,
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
    width: 12,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    height: 54,
    paddingRight: 26,
    borderRadius: 27,
  },
  pillImage: {
    width: 50,
    height: 50,
    borderRadius: 50,
    marginRight: 12,
    backgroundColor: "#E4E4E8",
  },
  pillLabel: {
    fontSize: 15,
    fontWeight: "500",
    color: COLORS.label,
  },
});
