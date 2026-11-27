import { Redirect } from "expo-router";
import { useSelector } from "react-redux";
import { RootState } from "../store";

export default function Index() {
  const { user } = useSelector((state: RootState) => state.auth);

  if (!user) return <Redirect href="/(auth)/login" />;
  return <Redirect href="/(tabs)" />;
}
