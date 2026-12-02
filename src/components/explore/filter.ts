import type { MenuItem } from "@/store/slices/menuSlice";
import { FilterState, PRICE_RANGES } from "./types";

/**
 * The slice's MenuItem has no rating or prepTime yet. These are read only if
 * the backend starts sending them; until then the related filters/sorts
 * simply don't affect the list.
 */
type OptionalStats = { rating?: number; prepTime?: number };
const stats = (item: MenuItem) => item as MenuItem & OptionalStats;

export function applyFilters(items: MenuItem[], f: FilterState): MenuItem[] {
  const q = f.query.trim().toLowerCase();
  const range = PRICE_RANGES[f.priceRange];

  const result = items.filter((item) => {
    // Search: name or description (the slice has no restaurant field)
    if (
      q &&
      !item.name.toLowerCase().includes(q) &&
      !(item.description ?? "").toLowerCase().includes(q)
    ) {
      return false;
    }

    if (f.categoryId && item.categoryId !== f.categoryId) return false;

    // Slice prices are minor units; PRICE_RANGES is in major units (GHS)
    const price = item.priceMinor / 100;
    if (price < range.min || price > range.max) return false;

    // Only apply the rating filter to items that actually have a rating
    const rating = stats(item).rating;
    if (typeof rating === "number" && rating < f.minRating) return false;

    return true;
  });

  // Missing values compare as equal, so the server's order is kept
  // (Array.sort is stable).
  const byDesc =
    (get: (i: MenuItem) => number | undefined) =>
    (a: MenuItem, b: MenuItem) => {
      const x = get(a);
      const y = get(b);
      if (x === undefined || y === undefined) return 0;
      return y - x;
    };

  switch (f.sort) {
    case "price_asc":
      result.sort((a, b) => a.priceMinor - b.priceMinor);
      break;
    case "price_desc":
      result.sort((a, b) => b.priceMinor - a.priceMinor);
      break;
    case "fastest":
      result.sort((a, b) => {
        const x = stats(a).prepTime;
        const y = stats(b).prepTime;
        if (x === undefined || y === undefined) return 0;
        return x - y;
      });
      break;
    case "rating":
    default:
      result.sort(byDesc((i) => stats(i).rating));
  }

  return result;
}

/** Number of filters excluding query (chips) */
export function activeFilterCount(f: FilterState): number {
  let n = 0;
  if (f.categoryId) n++;
  if (f.priceRange !== "any") n++;
  if (f.sort !== "popular") n++;
  if (f.minRating > 0) n++;
  return n;
}
