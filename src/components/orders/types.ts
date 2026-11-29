import { ImageSourcePropType } from "react-native";

export type OrderStatus =
  | "confirmed"
  | "preparing"
  | "picked_up"
  | "on_the_way"
  | "delivered"
  | "cancelled";

export type OrderLineItem = {
  name: string;
  quantity: number;
  price: number;
};

export type OrderCourier = {
  name: string;
  rating?: number;
  avatar?: string;
  phone?: string;
};

export type Order = {
  id: string;
  restaurant: {
    name: string;
    image: ImageSourcePropType;
  };
  items: OrderLineItem[];
  total: number;
  status: OrderStatus;
  placedAt: string; // ISO date
  etaMinutes?: number; // only for active
  courier?: OrderCourier;
  orderNumber?: string;
  rating?: number;
};

/** Steps shown in the stepper — "cancelled" is a terminal state, no stepper. */
export const ACTIVE_STEPS: OrderStatus[] = [
  "confirmed",
  "preparing",
  "on_the_way",
  "delivered",
];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  confirmed: "Confirmed",
  preparing: "Preparing",
  picked_up: "Picked up",
  on_the_way: "On the way",
  delivered: "Delivered",
  cancelled: "Cancelled",
};
