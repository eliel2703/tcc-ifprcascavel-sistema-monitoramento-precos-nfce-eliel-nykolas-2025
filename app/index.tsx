

import { Redirect } from "expo-router";
import { useAuth } from "../context/AuthContext";
import LoadingScreen from "./(auth)/loadingScreen";

export default function IndexScreen() {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (user) {
    return <Redirect href="/(tabs)/homeScreen" />;
  } else {
    return <Redirect href="/(auth)/startScreen" />;
  }
}
