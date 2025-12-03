

import { Stack } from "expo-router";
import { View, Platform } from "react-native";
import { AuthProvider } from "../context/AuthContext";
import { ThemeProvider, useTheme } from "../context/ThemeContext";
import { useEffect } from "react";
import { setButtonStyleAsync } from "expo-navigation-bar";

function RootStack() {
  const { theme, isDark } = useTheme();

  useEffect(() => {
    if (Platform.OS === "android") {
      setButtonStyleAsync(isDark ? "light" : "dark");
    }
  }, [isDark]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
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
          name="(auth)"
          options={{
            animation: "none",
            contentStyle: {
              backgroundColor: theme.background,
            },
          }}
        />
        <Stack.Screen
          name="(tabs)"
          options={{
            animation: "none",
            contentStyle: {
              backgroundColor: theme.background,
            },
          }}
        />
        <Stack.Screen
          name="product-history"
          options={{
            animation: "slide_from_right",
            contentStyle: {
              backgroundColor: theme.background,
            },
          }}
        />
        <Stack.Screen
          name="invoice-details"
          options={{
            animation: "slide_from_right",
            contentStyle: {
              backgroundColor: theme.background,
            },
          }}
        />
      </Stack>
    </View>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <RootStack />
      </AuthProvider>
    </ThemeProvider>
  );
}
