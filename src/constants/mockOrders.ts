// constants/mockOrders.ts
import { Order } from "@/components/orders/types";

export const MOCK_ORDERS: Order[] = [
  {
    id: "o1",
    orderNumber: "1001",
    status: "on_the_way",
    placedAt: new Date().toISOString(),
    etaMinutes: 12,
    total: 47.5,
    restaurant: {
      name: "Kelewele Kitchen",
      image: {
        uri: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400",
      },
    },
    items: [
      { name: "Jollof Rice", quantity: 1, price: 35 },
      { name: "Kelewele", quantity: 2, price: 6.25 },
    ],
    courier: {
      name: "Kwame Asante",
      phone: "+233200000000",
      rating: 4.9,
    },
  },
];
