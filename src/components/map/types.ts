import { Ionicons } from "@expo/vector-icons";

export type DeliveryAddress = {
  id: string;
  label: string; // "Home", "Work", "Other"
  line: string; // "12 Ring Road, Accra"
  lat: number;
  lng: number;
  icon?: keyof typeof Ionicons.glyphMap;
  instructions?: string;
};
