import { Ionicons } from "@expo/vector-icons";

export type DeliveryAddress = {
  id: string;
  label: string; // "Home", "Work", "Other"
  line: string; // "12 Ring Road, Accra"
  line1: string; // "12 Ring Road"
  line2?: string; // "Accra"
  city: string; // "Accra",
  country: string;
  region: string;
  lat: number;
  lng: number;
  icon?: keyof typeof Ionicons.glyphMap;
  instructions?: string;
};
