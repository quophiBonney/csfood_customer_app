import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  combineReducers,
  configureStore,
  type Reducer,
  type UnknownAction,
} from "@reduxjs/toolkit";
import {
  useDispatch,
  useSelector,
  type TypedUseSelectorHook,
} from "react-redux";
import { persistReducer, persistStore } from "redux-persist";
import authReducer, {
  deleteAccount,
  logout,
  logoutUser,
  wireRefreshFailure,
} from "./slices/authSlice";
import branchReducer from "./slices/branchSlice";
import cartReducer from "./slices/cartSlice";
import deliveryReducer from "./slices/deliverySlice";
import loyaltySliceReducer from "./slices/loyaltySlice";
import menuReducer from "./slices/menuSlice";
import orderReducer from "./slices/orderSlice";
import paymentReducer from "./slices/paymentSlice";
import restaurantReducer from "./slices/restaurantSlice";
import selectedItemReducer from "./slices/selectedItemSlice";
import settingsReducer from "./slices/settingsSlice";
const appReducer = combineReducers({
  menu: menuReducer,
  cart: cartReducer,
  order: orderReducer,
  auth: authReducer,
  payments: paymentReducer,
  settings: settingsReducer,
  branch: branchReducer,
  deliveryLocation: deliveryReducer,
  selectedItem: selectedItemReducer,
  loyalty: loyaltySliceReducer,
  restaurant: restaurantReducer,
});

type AppState = ReturnType<typeof appReducer>;

const rootReducer: Reducer<AppState, UnknownAction> = (state, action) => {
  if (
    state &&
    (logout.match(action) ||
      logoutUser.fulfilled.match(action) ||
      deleteAccount.fulfilled.match(action))
  ) {
    const { order: _order, payments: _payment, ...rest } = state;
    return appReducer(rest as unknown as AppState, action);
  }
  return appReducer(state, action);
};

const persistConfig = {
  key: "root",
  storage: AsyncStorage,
  whitelist: ["cart", "order"],
};

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false, // required for redux-persist
    }),
});

export const persistor = persistStore(store);

wireRefreshFailure(store.dispatch);

// Types
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
