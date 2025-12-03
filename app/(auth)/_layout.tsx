

import { Stack } from "expo-router";
import { useTheme } from "../../context/ThemeContext";

export default function AuthLayout() {
  const { theme } = useTheme();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: "slide_from_right",
        contentStyle: {
          backgroundColor: theme.background,
        },
      }}
    >
      <Stack.Screen
        name="loadingScreen"
        options={{
          animation: "none",
        }}
      />
      <Stack.Screen
        name="startScreen"
        options={{
          animation: "none",
        }}
      />
      <Stack.Screen
        name="loginScreen"
        options={{
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="signupScreen"
        options={{
          animation: "slide_from_right",
        }}
      />
    </Stack>
  );
}
