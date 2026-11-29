// // hooks/useOrder.ts
// import { Order } from "@/components/orders/types";
// import { MOCK_ORDERS } from "@/constants/mockOrders";
// import { useEffect, useState } from "react";

// const API_URL = process.env.EXPO_PUBLIC_API_URL;

// export function useOrder(orderId?: string) {
//   const [order, setOrder] = useState<Order | undefined>(undefined);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState<string>();

//   useEffect(() => {
//     if (!orderId) {
//       setLoading(false);
//       return;
//     }

//     let cancelled = false;
//     setLoading(true);
//     setError(undefined);

//     // No backend configured → fall back to mock data
//     if (!API_URL) {
//       const mock = MOCK_ORDERS.find((o) => o.id === orderId);
//       if (!mock) setError(`No mock order for id "${orderId}"`);
//       setOrder(mock);
//       setLoading(false);
//       return;
//     }

//     fetch(`${API_URL}/orders/${orderId}`)
//       .then((r) => {
//         if (!r.ok) throw new Error(`HTTP ${r.status}`);
//         return r.json();
//       })
//       .then((data: Order) => {
//         if (!cancelled) setOrder(data);
//       })
//       .catch((e) => {
//         if (cancelled) return;
//         const msg = e instanceof Error ? e.message : String(e);
//         setError(msg);
//         // graceful fallback so the screen isn't blank while you wire the backend
//         setOrder(MOCK_ORDERS.find((o) => o.id === orderId));
//       })
//       .finally(() => {
//         if (!cancelled) setLoading(false);
//       });

//     return () => {
//       cancelled = true;
//     };
//   }, [orderId]);

//   return { order, loading, error };
// }
// hooks/useOrder.ts  (UI-only mock: no backend needed)
import { Order, OrderStatus } from "@/components/orders/types";
import { useMemo, useState } from "react";

const BASE_ORDER = {
  id: "mock-1",
  orderNumber: "1042",
  restaurant: {
    name: "Mama's Kitchen",
    image: { uri: "https://picsum.photos/200" },
    // read by the tracking screen for the map pin
    location: { latitude: 5.6037, longitude: -0.187 },
  },
  items: [
    { name: "Jollof Rice", quantity: 2, price: 45 },
    { name: "Grilled Chicken", quantity: 1, price: 60 },
    { name: "Sobolo", quantity: 2, price: 15 },
  ],
  total: 180,
  placedAt: new Date().toISOString(),
  courier: {
    name: "Kwame Mensah",
    phone: "0240000000",
    // read by the tracking screen for the courier marker
    location: { latitude: 5.6115, longitude: -0.1745 },
  },
  // read by the tracking screen for the destination pin
  deliveryLocation: { latitude: 5.6205, longitude: -0.161 },
};

export function useOrder(orderId?: string) {
  const [status, setStatus] = useState<OrderStatus>("on_the_way");

  const order = useMemo(
    () =>
      ({
        ...BASE_ORDER,
        id: orderId ?? BASE_ORDER.id,
        status,
        etaMinutes: status === "delivered" ? undefined : 18,
      }) as unknown as Order,
    [orderId, status],
  );

  return { order, loading: false, error: null as string | null, setStatus };
}
