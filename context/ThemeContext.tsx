import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";
import { useColorScheme } from "react-native";

type ThemeMode = "light" | "dark" | "system";

interface ThemeColors {

  background: string;
  backgroundSecondary: string;
  backgroundTertiary: string;
  card: string;


  text: string;
  textSecondary: string;
  textTertiary: string;


  primary: string;
  primaryLight: string;
  primaryDark: string;


  success: string;
  successLight: string;
  error: string;
  errorLight: string;
  warning: string;
  warningLight: string;


  border: string;
  borderLight: string;
  shadow: string;
  overlay: string;


  statusBar: "light-content" | "dark-content";
}

const lightTheme: ThemeColors = {
  background: "#FFFFFF",
  backgroundSecondary: "#FFFFFF",
  backgroundTertiary: "#F9FAFB",
  card: "#FFFFFF",

  text: "#1F2937",
  textSecondary: "#6B7280",
  textTertiary: "#9CA3AF",

  primary: "#3498DB",
  primaryLight: "#EFF6FF",
  primaryDark: "#2563EB",

  success: "#10B981",
  successLight: "#ECFDF5",
  error: "#EF4444",
  errorLight: "#FEF2F2",
  warning: "#F59E0B",
  warningLight: "#FEF3C7",

  border: "#E5E7EB",
  borderLight: "#F3F4F6",
  shadow: "#000000",
  overlay: "rgba(0, 0, 0, 0.5)",

  statusBar: "dark-content",
};

const darkTheme: ThemeColors = {
  background: "#0F172A",
  backgroundSecondary: "#1E293B",
  backgroundTertiary: "#334155",
  card: "#1E293B",

  text: "#F1F5F9",
  textSecondary: "#CBD5E1",
  textTertiary: "#94A3B8",

  primary: "#60A5FA",
  primaryLight: "#1E3A8A",
  primaryDark: "#3B82F6",

  success: "#34D399",
  successLight: "#064E3B",
  error: "#F87171",
  errorLight: "#7F1D1D",
  warning: "#FBBF24",
  warningLight: "#78350F",

  border: "#334155",
  borderLight: "#475569",
  shadow: "#000000",
  overlay: "rgba(0, 0, 0, 0.7)",

  statusBar: "light-content",
};

interface ThemeContextType {
  theme: ThemeColors;
  themeMode: ThemeMode;
  isDark: boolean;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = "@gentracker_theme_mode";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemColorScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>("system");
  const [isReady, setIsReady] = useState(false);


  const getActiveTheme = (): ThemeColors => {
    if (themeMode === "system") {
      return systemColorScheme === "dark" ? darkTheme : lightTheme;
    }
    return themeMode === "dark" ? darkTheme : lightTheme;
  };

  const isDark = getActiveTheme() === darkTheme;


  useEffect(() => {
    loadThemeMode();
  }, []);


  useEffect(() => {
    if (isReady && themeMode === "system") {

    }
  }, [systemColorScheme, isReady, themeMode]);

  const loadThemeMode = async () => {
    try {
      const saved = await AsyncStorage.getItem(THEME_STORAGE_KEY);
      if (
        saved &&
        (saved === "light" || saved === "dark" || saved === "system")
      ) {
        setThemeModeState(saved as ThemeMode);
      }
    } catch (error) {
      console.error("Error loading theme:", error);
    } finally {
      setIsReady(true);
    }
  };

  const setThemeMode = async (mode: ThemeMode) => {
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
      setThemeModeState(mode);
    } catch (error) {
      console.error("Error saving theme:", error);
    }
  };

  if (!isReady) {
    return null;
  }

  return (
    <ThemeContext.Provider
      value={{
        theme: getActiveTheme(),
        themeMode,
        isDark,
        setThemeMode,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return context;
}
