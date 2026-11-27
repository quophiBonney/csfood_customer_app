import AsyncStorage from "@react-native-async-storage/async-storage";
import { combineReducers, configureStore } from "@reduxjs/toolkit";
import { persistReducer, persistStore } from "redux-persist";
import authReducer from "./slices/authSlice";
import branchReducer from "./slices/branchSlice";
import cartReducer from "./slices/cartSlice";
import deliveryReducer from "./slices/deliverySlice";
import menuReducer from "./slices/menuSlice";
import orderReducer from "./slices/orderSlice";
import paymentReducer from "./slices/paymentSlice";
import restaurantReducer from "./slices/restaurantSlice";
import selectedItemReducer from "./slices/selectedItemSlice";

// ✅ Combine reducers (important for persist)
const rootReducer = combineReducers({
  menu: menuReducer,
  cart: cartReducer,
  order: orderReducer,
  auth: authReducer,
  payment: paymentReducer,
  branch: branchReducer,
  deliveryLocation: deliveryReducer,
  selectedItem: selectedItemReducer,
  restaurant: restaurantReducer,
});

// ✅ Persist config
const persistConfig = {
  key: "root",
  storage: AsyncStorage,
  whitelist: ["cart", "auth", "order"], // 👈 persist cart, auth, orders
};

// ✅ Wrap reducer
const persistedReducer = persistReducer(persistConfig, rootReducer);

// ✅ Store
export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false, // required for redux-persist
    }),
});

// ✅ Persistor
export const persistor = persistStore(store);

// Types
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
