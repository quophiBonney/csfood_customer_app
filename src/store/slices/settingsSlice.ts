// redux/slices/settingsSlice.ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";

const STORAGE_KEY = "app_settings_v1";

export type SettingsState = {
  biometricsEnabled: boolean;
  appLockEnabled: boolean;
  notificationsEnabled: boolean;
  darkMode: boolean;
  currency: string;
  language: string;
  /** Hydration flag — false until AsyncStorage has been read once. */
  loaded: boolean;
};

const initialState: SettingsState = {
  biometricsEnabled: true,
  appLockEnabled: false,
  notificationsEnabled: true,
  darkMode: false,
  currency: "GHS",
  language: "en",
  loaded: false,
};

/** Call once on app boot (or lazily from AccountScreen). */
export const loadSettings = createAsyncThunk<Partial<SettingsState>, void>(
  "settings/load",
  async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  },
);

type PersistedShape = Omit<SettingsState, "loaded">;

const persist = (state: SettingsState) => {
  const data: PersistedShape = {
    biometricsEnabled: state.biometricsEnabled,
    appLockEnabled: state.appLockEnabled,
    notificationsEnabled: state.notificationsEnabled,
    darkMode: state.darkMode,
    currency: state.currency,
    language: state.language,
  };
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch(() => {});
};

const settingsSlice = createSlice({
  name: "settings",
  initialState,
  reducers: {
    /**
     * Update a single preference. Persists fire-and-forget.
     * In a strict architecture you'd move `persist` to a listener
     * middleware, but this is idiomatic enough for a consumer app.
     */
    setPreference<K extends keyof SettingsState>(
      state: SettingsState,
      action: PayloadAction<{ key: K; value: SettingsState[K] }>,
    ) {
      const { key, value } = action.payload;
      if (key === "loaded") return;
      (state as any)[key] = value;
      persist(state);
    },
    resetSettings() {
      AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
      return { ...initialState, loaded: true };
    },
  },
  extraReducers: (builder) => {
    builder.addCase(loadSettings.fulfilled, (state, action) => {
      Object.assign(state, action.payload, { loaded: true });
    });
    builder.addCase(loadSettings.rejected, (state) => {
      state.loaded = true;
    });
  },
});

export const { setPreference, resetSettings } = settingsSlice.actions;

export const selectSettings = (s: { settings: SettingsState }) => s.settings;
export const selectPreference = <K extends keyof SettingsState>(
  s: { settings: SettingsState },
  key: K,
) => s.settings[key];

export default settingsSlice.reducer;
