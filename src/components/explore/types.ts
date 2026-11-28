import { ImageSourcePropType } from "react-native";

export type Category = {
  id: string;
  name: string;
  icon?: string; // Ionicons name
};

export type MenuItem = {
  id: string;
  name: string;
  image: ImageSourcePropType;
  restaurant: string;
  categoryId: string;
  price: number;
  rating: number;
  reviews?: string;
  prepTime: number; // minutes
};

export type SortOption =
  "popular" | "rating" | "price_asc" | "price_desc" | "fastest";
export type PriceRangeKey =
  "any" | "under20" | "20to50" | "50to100" | "above100";

export type FilterState = {
  query: string;
  categoryId: string | null;
  priceRange: PriceRangeKey;
  sort: SortOption;
  minRating: number; // 0 = any
};

export const PRICE_RANGES: Record<
  PriceRangeKey,
  { label: string; min: number; max: number }
> = {
  any: { label: "Any price", min: 0, max: Infinity },
  under20: { label: "Under GHS 20", min: 0, max: 20 },
  "20to50": { label: "GHS 20 – 50", min: 20, max: 50 },
  "50to100": { label: "GHS 50 – 100", min: 50, max: 100 },
  above100: { label: "Above GHS 100", min: 100, max: Infinity },
};

export const SORT_OPTIONS: Record<SortOption, string> = {
  popular: "Popular",
  rating: "Rating: High to Low",
  price_asc: "Price: Low to High",
  price_desc: "Price: High to Low",
  fastest: "Fastest delivery",
};

export const RATING_OPTIONS = [
  { value: 0, label: "Any rating" },
  { value: 3, label: "3.0+" },
  { value: 4, label: "4.0+" },
  { value: 4.5, label: "4.5+" },
];

export const DEFAULT_FILTERS: FilterState = {
  query: "",
  categoryId: null,
  priceRange: "any",
  sort: "popular",
  minRating: 0,
};
