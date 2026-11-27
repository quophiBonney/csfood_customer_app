import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import axios from "axios";
import { baseUrl } from "@/services/api";

type ApiMenuItem = {
  _id: string;
  name: string;
  price: number;
  image?: string;
  imagePublicId?: string;
  isAvailable?: boolean;
  averageRating?: number;
  rating?: number;
  ratings?: { userId: string; value: number; comment?: string }[];
};

type ApiMenu = {
  _id: string;
  restaurantId: string;
  name: string;
  menuImage?: string;
  menuImagePublicId?: string;
  items: ApiMenuItem[];
  createdAt?: string;
  updatedAt?: string;
  __v?: number;
};

export type MenuItem = {
  _id: string;
  name: string;
  price: number;
  image?: string;
  imagePublicId?: string;
  isAvailable: boolean;
  averageRating: number;
  rating?: number;
  ratings?: { userId: string; value: number; comment?: string }[];
  restaurantId: string;
};

export type Menu = {
  _id: string;
  restaurantId: string;
  name: string;
  menuImage?: string;
  menuImagePublicId?: string;
  items: MenuItem[];
  createdAt?: string;
  updatedAt?: string;
  __v?: number;
};

type MenuState = {
  menus: Menu[];
  selectedMenu: Menu | null;
  loading: boolean;
  error: string | null;
};

const initialState: MenuState = {
  menus: [],
  selectedMenu: null,
  loading: false,
  error: null,
};

const getApiErrorMessage = (error: any, fallback: string) =>
  error?.response?.data?.error ||
  error?.response?.data?.message ||
  error?.message ||
  fallback;

const normalizeMenuItem = (
  item: ApiMenuItem,
  restaurantId: string,
): MenuItem => ({
  _id: item._id,
  name: item.name,
  price: item.price,
  image: item.image,
  imagePublicId: item.imagePublicId,
  isAvailable: item.isAvailable ?? true,
  averageRating: item.averageRating ?? 0,
  rating: item.rating,
  ratings: item.ratings ?? [],
  restaurantId,
});

const normalizeMenu = (menu: ApiMenu): Menu => ({
  _id: menu._id,
  restaurantId: menu.restaurantId,
  name: menu.name,
  menuImage: menu.menuImage,
  menuImagePublicId: menu.menuImagePublicId,
  createdAt: menu.createdAt,
  updatedAt: menu.updatedAt,
  __v: menu.__v,
  items: (menu.items ?? []).map((item) =>
    normalizeMenuItem(item, menu.restaurantId),
  ),
});

const normalizeMenus = (menus: ApiMenu[] = []): Menu[] =>
  menus.map((menu) => normalizeMenu(menu));

const replaceMenuInList = (menus: Menu[], updatedMenu: Menu) =>
  menus.map((menu) => (menu._id === updatedMenu._id ? updatedMenu : menu));

const removeMenuFromList = (menus: Menu[], menuId: string) =>
  menus.filter((menu) => menu._id !== menuId);

const updateMenuItemInMenu = (
  menu: Menu,
  itemId: string,
  partialItem: Partial<MenuItem>,
): Menu => ({
  ...menu,
  items: menu.items.map((item) =>
    item._id === itemId
      ? {
          ...item,
          ...partialItem,
          restaurantId: partialItem.restaurantId ?? item.restaurantId,
        }
      : item,
  ),
});

const removeMenuItemFromMenu = (menu: Menu, itemId: string): Menu => ({
  ...menu,
  items: menu.items.filter((item) => item._id !== itemId),
});

export const createMenu = createAsyncThunk<
  Menu,
  { restaurantId: string; data: FormData | Record<string, unknown> },
  { rejectValue: string }
>("menu/createMenu", async ({ restaurantId, data }, { rejectWithValue }) => {
  try {
    const res = await axios.post(
      `${baseUrl}/restaurants/${restaurantId}/menus`,
      data,
      {
        headers:
          data instanceof FormData
            ? { "Content-Type": "multipart/form-data" }
            : undefined,
      },
    );

    return normalizeMenu(res.data as ApiMenu);
  } catch (error: any) {
    return rejectWithValue(getApiErrorMessage(error, "Failed to create menu"));
  }
});

export const fetchMenus = createAsyncThunk<
  Menu[],
  string,
  { rejectValue: string }
>("menu/fetchMenus", async (restaurantId, { rejectWithValue }) => {
  try {
    const res = await axios.get(`${baseUrl}/restaurants/${restaurantId}/menus`);
    return normalizeMenus(res.data as ApiMenu[]);
  } catch (error: any) {
    return rejectWithValue(getApiErrorMessage(error, "Failed to fetch menus"));
  }
});

export const getMenusByRestaurant = createAsyncThunk<
  Menu[],
  string,
  { rejectValue: string }
>("menu/getMenusByRestaurant", async (restaurantId, { rejectWithValue }) => {
  try {
    const res = await axios.get(`${baseUrl}/restaurants/${restaurantId}/menus`);
    return normalizeMenus(res.data as ApiMenu[]);
  } catch (error: any) {
    return rejectWithValue(getApiErrorMessage(error, "Failed to fetch menus"));
  }
});

export const getMenuById = createAsyncThunk<
  Menu,
  string,
  { rejectValue: string }
>("menu/getMenuById", async (menuId, { rejectWithValue }) => {
  try {
    const res = await axios.get(`${baseUrl}/menus/${menuId}`);
    return normalizeMenu(res.data as ApiMenu);
  } catch (error: any) {
    return rejectWithValue(getApiErrorMessage(error, "Failed to fetch menu"));
  }
});

export const updateMenu = createAsyncThunk<
  Menu,
  { menuId: string; data: Partial<Menu> },
  { rejectValue: string }
>("menu/updateMenu", async ({ menuId, data }, { rejectWithValue }) => {
  try {
    const res = await axios.put(`${baseUrl}/menus/${menuId}`, data);
    return normalizeMenu(res.data as ApiMenu);
  } catch (error: any) {
    return rejectWithValue(getApiErrorMessage(error, "Failed to update menu"));
  }
});

export const deleteMenu = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>("menu/deleteMenu", async (menuId, { rejectWithValue }) => {
  try {
    await axios.delete(`${baseUrl}/menus/${menuId}`);
    return menuId;
  } catch (error: any) {
    return rejectWithValue(getApiErrorMessage(error, "Failed to delete menu"));
  }
});

export const updateMenuItem = createAsyncThunk<
  { menuId: string; itemId: string; updatedItem: Partial<MenuItem> },
  { menuId: string; itemId: string; data: Partial<MenuItem> },
  { rejectValue: string }
>(
  "menu/updateMenuItem",
  async ({ menuId, itemId, data }, { rejectWithValue }) => {
    try {
      const res = await axios.put(
        `${baseUrl}/menus/${menuId}/items/${itemId}`,
        data,
      );

      const returnedItem = res.data as Partial<MenuItem>;
      return {
        menuId,
        itemId,
        updatedItem: {
          ...data,
          ...returnedItem,
        },
      };
    } catch (error: any) {
      return rejectWithValue(
        getApiErrorMessage(error, "Failed to update menu item"),
      );
    }
  },
);

export const deleteMenuItem = createAsyncThunk<
  { menuId: string; updatedMenu: Menu },
  { menuId: string; itemId: string },
  { rejectValue: string }
>("menu/deleteMenuItem", async ({ menuId, itemId }, { rejectWithValue }) => {
  try {
    const res = await axios.delete(
      `${baseUrl}/menus/${menuId}/items/${itemId}`,
    );
    const apiMenu = (res.data?.menu ?? res.data) as ApiMenu;
    return {
      menuId,
      updatedMenu: normalizeMenu(apiMenu),
    };
  } catch (error: any) {
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to delete menu item"),
    );
  }
});

export const addRatingToItem = createAsyncThunk<
  { menuId: string; itemId: string; value: number; averageRating?: number },
  { menuId: string; itemId: string; value: number; comment?: string },
  { rejectValue: string }
>(
  "menu/addRatingToItem",
  async ({ menuId, itemId, value, comment }, { rejectWithValue }) => {
    try {
      const res = await axios.post(
        `${baseUrl}/menus/${menuId}/items/${itemId}/ratings`,
        {
          value,
          comment,
        },
      );

      return {
        menuId,
        itemId,
        value,
        averageRating: res.data?.averageRating,
      };
    } catch (error: any) {
      return rejectWithValue(getApiErrorMessage(error, "Failed to add rating"));
    }
  },
);

const menuSlice = createSlice({
  name: "menu",
  initialState,
  reducers: {
    clearSelectedMenu: (state) => {
      state.selectedMenu = null;
    },
    setSelectedMenu: (state, action: PayloadAction<Menu | null>) => {
      state.selectedMenu = action.payload;
    },
    upsertMenu: (state, action: PayloadAction<Menu>) => {
      const index = state.menus.findIndex(
        (menu) => menu._id === action.payload._id,
      );

      if (index >= 0) {
        state.menus[index] = action.payload;
      } else {
        state.menus.unshift(action.payload);
      }

      if (state.selectedMenu?._id === action.payload._id) {
        state.selectedMenu = action.payload;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(createMenu.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createMenu.fulfilled, (state, action) => {
        state.loading = false;
        state.menus.unshift(action.payload);
      })
      .addCase(createMenu.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? "Failed to create menu";
      })

      .addCase(fetchMenus.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMenus.fulfilled, (state, action: PayloadAction<Menu[]>) => {
        state.loading = false;
        state.menus = action.payload;
      })
      .addCase(fetchMenus.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? "Failed to fetch menus";
      })

      .addCase(getMenusByRestaurant.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(
        getMenusByRestaurant.fulfilled,
        (state, action: PayloadAction<Menu[]>) => {
          state.loading = false;
          state.menus = action.payload;
        },
      )
      .addCase(getMenusByRestaurant.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? "Failed to fetch menus";
      })

      .addCase(getMenuById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getMenuById.fulfilled, (state, action: PayloadAction<Menu>) => {
        state.loading = false;
        state.selectedMenu = action.payload;
      })
      .addCase(getMenuById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? "Failed to fetch menu";
      })

      .addCase(updateMenu.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateMenu.fulfilled, (state, action: PayloadAction<Menu>) => {
        state.loading = false;
        state.menus = replaceMenuInList(state.menus, action.payload);

        if (state.selectedMenu?._id === action.payload._id) {
          state.selectedMenu = action.payload;
        }
      })
      .addCase(updateMenu.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? "Failed to update menu";
      })

      .addCase(deleteMenu.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteMenu.fulfilled, (state, action: PayloadAction<string>) => {
        state.loading = false;
        state.menus = removeMenuFromList(state.menus, action.payload);

        if (state.selectedMenu?._id === action.payload) {
          state.selectedMenu = null;
        }
      })
      .addCase(deleteMenu.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? "Failed to delete menu";
      })

      .addCase(updateMenuItem.fulfilled, (state, action) => {
        const { menuId, itemId, updatedItem } = action.payload;

        state.menus = state.menus.map((menu) =>
          menu._id === menuId
            ? updateMenuItemInMenu(menu, itemId, updatedItem)
            : menu,
        );

        if (state.selectedMenu?._id === menuId) {
          state.selectedMenu = updateMenuItemInMenu(
            state.selectedMenu,
            itemId,
            updatedItem,
          );
        }
      })

      .addCase(deleteMenuItem.fulfilled, (state, action) => {
        const { menuId, updatedMenu } = action.payload;

        state.menus = state.menus.map((menu) =>
          menu._id === menuId ? updatedMenu : menu,
        );

        if (state.selectedMenu?._id === menuId) {
          state.selectedMenu = updatedMenu;
        }
      })

      .addCase(addRatingToItem.fulfilled, (state, action) => {
        const { menuId, itemId, value, averageRating } = action.payload;

        state.menus = state.menus.map((menu) =>
          menu._id === menuId
            ? updateMenuItemInMenu(menu, itemId, {
                rating: value,
                averageRating: averageRating ?? value,
              })
            : menu,
        );

        if (state.selectedMenu?._id === menuId) {
          state.selectedMenu = updateMenuItemInMenu(
            state.selectedMenu,
            itemId,
            {
              rating: value,
              averageRating: averageRating ?? value,
            },
          );
        }
      });
  },
});

export const { clearSelectedMenu, setSelectedMenu, upsertMenu } =
  menuSlice.actions;

export default menuSlice.reducer;
