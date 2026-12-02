import { api } from "@/services/api";
import {
  createAsyncThunk,
  createSelector,
  createSlice,
} from "@reduxjs/toolkit";

/* ────────────────────────────────────────────────────────────────
 * Types — mirror what the PUBLIC menu endpoints return
 *   GET /menu/categories  → MenuCategory[]
 *   GET /menu/items       → MenuItem[]   (per branch)
 * All prices are integer MINOR units (e.g. pesewas), never decimals.
 * ──────────────────────────────────────────────────────────────── */

export type MenuCategory = {
  _id: string;
  name: string;
  description?: string;
  imageUrl?: string;
  sortOrder?: number;
  isActive?: boolean;
};

export type MenuModifier = {
  _id: string;
  name: string;
  priceMinor: number;
  category?: string; // free-form group label: "Drinks", "Extras", "Sides"…
};

export type MenuItem = {
  _id: string;
  categoryId: string;
  name: string;
  description?: string;
  imageUrl?: string;
  /** Already resolved for the requested branch (branch override applied). */
  priceMinor: number;
  modifiers: MenuModifier[];
};

type LoadStatus = "idle" | "loading" | "succeeded" | "failed";

/** Items for ONE category at ONE branch. Kept apart from the home `items` list. */
type CategoryItemsEntry = {
  items: MenuItem[];
  status: LoadStatus;
  error: string | null;
};

type MenuState = {
  categories: MenuCategory[];
  categoriesStatus: LoadStatus;
  categoriesError: string | null;

  items: MenuItem[];
  /** Branch the current `items` belong to (prices/availability are per branch). */
  itemsBranchId: string | null;
  itemsStatus: LoadStatus;
  itemsError: string | null;

  /**
   * Per-category item lists, keyed by `${branchId}:${categoryId}`.
   * Used by the category screen; the home menu list uses `items` above.
   */
  categoryItems: Record<string, CategoryItemsEntry>;
};

const initialState: MenuState = {
  categories: [],
  categoriesStatus: "idle",
  categoriesError: null,

  items: [],
  itemsBranchId: null,
  itemsStatus: "idle",
  itemsError: null,

  categoryItems: {},
};

/* ────────────────────────────────────────────────────────────────
 * Helpers
 * ──────────────────────────────────────────────────────────────── */

/** Cache key for per-category items. */
export const categoryItemsKey = (branchId: string, categoryId: string) =>
  `${branchId}:${categoryId}`;

/** Change to your currency symbol / code. */
export const CURRENCY_SYMBOL = "GH₵";

/** 2550 → "GH₵ 25.50" */
export const formatPrice = (minor: number, symbol: string = CURRENCY_SYMBOL) =>
  `${symbol} ${(minor / 100).toFixed(2)}`;

/** Item price + the chosen modifiers, in minor units. */
export const itemTotalMinor = (
  item: Pick<MenuItem, "priceMinor" | "modifiers">,
  selectedModifierIds: string[] = [],
) => {
  const chosen = new Set(selectedModifierIds);
  const extras = item.modifiers
    .filter((m) => chosen.has(m._id))
    .reduce((sum, m) => sum + m.priceMinor, 0);
  return item.priceMinor + extras;
};

/** Group an item's modifiers by their label for display ("Drinks", "Extras"…). */
export const groupModifiers = (modifiers: MenuModifier[]) => {
  const groups: Record<string, MenuModifier[]> = {};
  for (const m of modifiers) {
    const key = m.category?.trim() || "Extras";
    (groups[key] ??= []).push(m);
  }
  return Object.entries(groups).map(([title, data]) => ({ title, data }));
};

/** Accepts `[...]`, `{ data: [...] }` or `{ data: { <key>: [...] } }`. */
function unwrapList<T>(body: any, key: string): T[] {
  const d = body?.data ?? body;
  if (Array.isArray(d)) return d as T[];
  if (Array.isArray(d?.[key])) return d[key] as T[];
  return [];
}

function errorMessage(err: any, fallback: string): string {
  const body = err?.response?.data;
  const e = body?.error ?? body;
  if (typeof e === "string") return e;
  return e?.message ?? err?.message ?? fallback;
}

const normalizeCategory = (c: any): MenuCategory => ({
  _id: String(c._id),
  name: c.name,
  description: c.description,
  imageUrl: c.imageUrl,
  sortOrder: c.sortOrder ?? 0,
  isActive: c.isActive ?? true,
});

const normalizeItem = (i: any): MenuItem => ({
  _id: String(i._id),
  categoryId: String(i.categoryId),
  name: i.name,
  description: i.description,
  imageUrl: i.imageUrl,
  priceMinor: i.priceMinor ?? 0,
  modifiers: (i.modifiers ?? []).map((m: any): MenuModifier => ({
    _id: String(m._id),
    name: m.name,
    priceMinor: m.priceMinor ?? 0,
    category: m.category,
  })),
});

/* ────────────────────────────────────────────────────────────────
 * Thunks
 * ──────────────────────────────────────────────────────────────── */

/** GET /menu/categories — active categories, already sorted by the server. */
export const fetchCategories = createAsyncThunk<
  MenuCategory[],
  void,
  { rejectValue: string }
>("menu/fetchCategories", async (_, { rejectWithValue }) => {
  try {
    const res = await api.get("/menus/categories");
    return unwrapList<any>(res.data, "categories").map(normalizeCategory);
  } catch (err) {
    return rejectWithValue(errorMessage(err, "Failed to load categories"));
  }
});

/**
 * GET /menu/items?branchId=…
 * Returns only items that are active AND available at this branch, with the
 * branch's price override already applied. Filter by category on the client
 * with `selectItemsByCategory`.
 */
export const fetchMenuItems = createAsyncThunk<
  MenuItem[],
  { branchId: string },
  { rejectValue: string }
>("menu/fetchMenuItems", async ({ branchId }, { rejectWithValue }) => {
  if (!branchId) {
    return rejectWithValue("Please select a branch first.");
  }
  try {
    const res = await api.get("/menus/items", { params: { branchId } });
    return unwrapList<any>(res.data, "items").map(normalizeItem);
  } catch (err) {
    return rejectWithValue(errorMessage(err, "Failed to load menu items"));
  }
});

/**
 * GET /menu/items?branchId=…&categoryId=…
 * Items of ONE category at ONE branch (branch price/availability applied).
 * Independent of fetchMenuItems — it never touches the home `items` list.
 */
export const fetchCategoryItems = createAsyncThunk<
  MenuItem[],
  { branchId: string; categoryId: string },
  { rejectValue: string }
>(
  "menu/fetchCategoryItems",
  async ({ branchId, categoryId }, { rejectWithValue }) => {
    if (!branchId) return rejectWithValue("Please select a branch first.");
    if (!categoryId) return rejectWithValue("Category is required.");
    try {
      const res = await api.get("/menus/items", {
        params: { branchId, categoryId },
      });
      return (
        unwrapList<any>(res.data, "items")
          .map(normalizeItem)
          // Safety net: never show another category's items, even if the
          // server ignores the categoryId filter.
          .filter((i) => i.categoryId === categoryId)
      );
    } catch (err) {
      return rejectWithValue(errorMessage(err, "Failed to load items"));
    }
  },
);

/* ────────────────────────────────────────────────────────────────
 * Slice
 * ──────────────────────────────────────────────────────────────── */

const menuSlice = createSlice({
  name: "menu",
  initialState,
  reducers: {
    clearMenuErrors(state) {
      state.categoriesError = null;
      state.itemsError = null;
    },
    /** Drop cached items (e.g. when the user switches branch). */
    resetMenuItems(state) {
      state.items = [];
      state.itemsBranchId = null;
      state.itemsStatus = "idle";
      state.itemsError = null;
      state.categoryItems = {};
    },
  },
  extraReducers: (builder) => {
    builder
      /* ── categories ───────────────────────────────────────── */
      .addCase(fetchCategories.pending, (state) => {
        state.categoriesStatus = "loading";
        state.categoriesError = null;
      })
      .addCase(fetchCategories.fulfilled, (state, action) => {
        state.categoriesStatus = "succeeded";
        state.categories = action.payload;
      })
      .addCase(fetchCategories.rejected, (state, action) => {
        state.categoriesStatus = "failed";
        state.categoriesError = action.payload ?? "Failed to load categories";
      })

      /* ── items ────────────────────────────────────────────── */
      .addCase(fetchMenuItems.pending, (state, action) => {
        const branchId = action.meta.arg.branchId;
        state.itemsStatus = "loading";
        state.itemsError = null;
        // Different branch → old items have the wrong prices/availability.
        if (state.itemsBranchId !== branchId) {
          state.items = [];
          state.itemsBranchId = branchId;
        }
      })
      .addCase(fetchMenuItems.fulfilled, (state, action) => {
        // Ignore a late response for a branch the user has since left.
        if (action.meta.arg.branchId !== state.itemsBranchId) return;
        state.itemsStatus = "succeeded";
        state.items = action.payload;
      })
      .addCase(fetchMenuItems.rejected, (state, action) => {
        if (action.meta.arg.branchId !== state.itemsBranchId) return;
        state.itemsStatus = "failed";
        state.itemsError = action.payload ?? "Failed to load menu items";
      })

      /* ── items of one category ────────────────────────────── */
      .addCase(fetchCategoryItems.pending, (state, action) => {
        const { branchId, categoryId } = action.meta.arg;
        const key = categoryItemsKey(branchId, categoryId);
        const prev = state.categoryItems[key];
        state.categoryItems[key] = {
          items: prev?.items ?? [], // keep showing cached items while refreshing
          status: "loading",
          error: null,
        };
      })
      .addCase(fetchCategoryItems.fulfilled, (state, action) => {
        const { branchId, categoryId } = action.meta.arg;
        state.categoryItems[categoryItemsKey(branchId, categoryId)] = {
          items: action.payload,
          status: "succeeded",
          error: null,
        };
      })
      .addCase(fetchCategoryItems.rejected, (state, action) => {
        const { branchId, categoryId } = action.meta.arg;
        const key = categoryItemsKey(branchId, categoryId);
        state.categoryItems[key] = {
          items: state.categoryItems[key]?.items ?? [],
          status: "failed",
          error: action.payload ?? "Failed to load items",
        };
      });
  },
});

export const { clearMenuErrors, resetMenuItems } = menuSlice.actions;

/* ────────────────────────────────────────────────────────────────
 * Selectors
 * ──────────────────────────────────────────────────────────────── */

type S = { menu: MenuState };

export const selectCategories = (s: S) => s.menu.categories;
export const selectMenuItems = (s: S) => s.menu.items;
export const selectMenuItemsBranchId = (s: S) => s.menu.itemsBranchId;

export const selectCategoriesLoading = (s: S) =>
  s.menu.categoriesStatus === "loading";
export const selectItemsLoading = (s: S) => s.menu.itemsStatus === "loading";

export const selectItemById = (s: S, itemId: string) =>
  s.menu.items.find((i) => i._id === itemId);

export const selectCategoryById = (s: S, categoryId: string) =>
  s.menu.categories.find((c) => c._id === categoryId);

/** Pass `null` for "All". Memoised so useSelector doesn't re-render needlessly. */
export const selectItemsByCategory = createSelector(
  [selectMenuItems, (_: S, categoryId: string | null) => categoryId],
  (items, categoryId) =>
    categoryId ? items.filter((i) => i.categoryId === categoryId) : items,
);

/** Items/status for one category at one branch (undefined until requested). */
export const selectCategoryItemsEntry = (
  s: S,
  branchId: string,
  categoryId: string,
) => s.menu.categoryItems[categoryItemsKey(branchId, categoryId)];

export default menuSlice.reducer;
