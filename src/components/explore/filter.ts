import { FilterState, MenuItem, PRICE_RANGES } from "./types";

export function applyFilters(items: MenuItem[], f: FilterState): MenuItem[] {
  const q = f.query.trim().toLowerCase();
  const range = PRICE_RANGES[f.priceRange];

  const result = items.filter((item) => {
    if (
      q &&
      !item.name.toLowerCase().includes(q) &&
      !item.restaurant.toLowerCase().includes(q)
    ) {
      return false;
    }
    if (f.categoryId && item.categoryId !== f.categoryId) return false;
    if (item.price < range.min || item.price > range.max) return false;
    if (item.rating < f.minRating) return false;
    return true;
  });

  switch (f.sort) {
    case "rating":
      result.sort((a, b) => b.rating - a.rating);
      break;
    case "price_asc":
      result.sort((a, b) => a.price - b.price);
      break;
    case "price_desc":
      result.sort((a, b) => b.price - a.price);
      break;
    case "fastest":
      result.sort((a, b) => a.prepTime - b.prepTime);
      break;
    default:
      result.sort((a, b) => b.rating - a.rating);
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
