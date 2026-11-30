export type SortOrder = "default" | "az" | "za";

export const SORT_OPTIONS: Record<SortOrder, string> = {
  default: "Default",
  az: "Name: A to Z",
  za: "Name: Z to A",
};

export type PriceRangeKey = "all" | "under10" | "10to25" | "25to50" | "over50";

export const PRICE_RANGES: Record<
  PriceRangeKey,
  { label: string; min: number; max: number }
> = {
  all: { label: "Any price", min: 0, max: Infinity },
  under10: { label: "Under $10", min: 0, max: 10 },
  "10to25": { label: "$10 – $25", min: 10, max: 25 },
  "25to50": { label: "$25 – $50", min: 25, max: 50 },
  over50: { label: "Over $50", min: 50, max: Infinity },
};

export type DiscountKey = "all" | "any" | "10" | "25" | "50";

export const DISCOUNT_OPTIONS: Record<
  DiscountKey,
  { label: string; minPercent: number }
> = {
  all: { label: "All items", minPercent: 0 },
  any: { label: "Discounted only", minPercent: 1 },
  "10": { label: "10% off or more", minPercent: 10 },
  "25": { label: "25% off or more", minPercent: 25 },
  "50": { label: "50% off or more", minPercent: 50 },
};

export type CategoryFilterState = {
  sort: SortOrder;
  priceRange: PriceRangeKey;
  discount: DiscountKey;
};

export const DEFAULT_CATEGORY_FILTERS: CategoryFilterState = {
  sort: "default",
  priceRange: "all",
  discount: "all",
};

export function countActiveFilters(f: CategoryFilterState): number {
  return (
    (f.sort !== "default" ? 1 : 0) +
    (f.priceRange !== "all" ? 1 : 0) +
    (f.discount !== "all" ? 1 : 0)
  );
}

// Adjust these field names to match your actual item schema.
type FilterableItem = {
  name: string;
  price: number;
  discountPercent?: number;
};

export function applyCategoryFilters<T extends FilterableItem>(
  items: T[],
  filters: CategoryFilterState,
): T[] {
  const { min, max } = PRICE_RANGES[filters.priceRange];
  const { minPercent } = DISCOUNT_OPTIONS[filters.discount];

  const result = items.filter((item) => {
    const inPrice = item.price >= min && item.price < max;
    const inDiscount =
      minPercent === 0 || (item.discountPercent ?? 0) >= minPercent;
    return inPrice && inDiscount;
  });

  if (filters.sort === "az") {
    result.sort((a, b) => a.name.localeCompare(b.name));
  } else if (filters.sort === "za") {
    result.sort((a, b) => b.name.localeCompare(a.name));
  }

  return result;
}
