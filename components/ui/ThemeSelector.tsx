import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useTheme } from "../../context/ThemeContext";

export default function ThemeSelector() {
  const { theme, themeMode, setThemeMode } = useTheme();

  const options: {
    mode: "light" | "dark" | "system";
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
  }[] = [
    { mode: "light", icon: "sunny", label: "Claro" },
    { mode: "dark", icon: "moon", label: "Escuro" },
    { mode: "system", icon: "phone-portrait", label: "Sistema" },
  ];

  return (
    <View style={[styles.container, { backgroundColor: theme.card }]}>
      <View style={styles.header}>
        <Ionicons name="color-palette" size={20} color={theme.primary} />
        <Text style={[styles.title, { color: theme.text }]}>Tema do App</Text>
      </View>

      <View style={styles.optionsContainer}>
        {options.map((option) => {
          const isSelected = themeMode === option.mode;
          return (
            <TouchableOpacity
              key={option.mode}
              style={[
                styles.option,
                {
                  backgroundColor: isSelected
                    ? theme.primaryLight
                    : theme.backgroundTertiary,
                  borderColor: isSelected ? theme.primary : "transparent",
                },
              ]}
              onPress={() => setThemeMode(option.mode)}
              activeOpacity={0.7}
            >
              <Ionicons
                name={option.icon}
                size={24}
                color={isSelected ? theme.primary : theme.textSecondary}
              />
              <Text
                style={[
                  styles.optionText,
                  {
                    color: isSelected ? theme.primary : theme.textSecondary,
                    fontWeight: isSelected ? "600" : "400",
                  },
                ]}
              >
                {option.label}
              </Text>
              {isSelected && (
                <Ionicons
                  name="checkmark-circle"
                  size={20}
                  color={theme.primary}
                />
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={[styles.hint, { color: theme.textTertiary }]}>
        {themeMode === "system"
          ? "Segue o tema do sistema automaticamente"
          : themeMode === "dark"
          ? "Modo escuro ativado"
          : "Modo claro ativado"}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    padding: 16,
    gap: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
  },
  optionsContainer: {
    gap: 12,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 12,
    gap: 12,
    borderWidth: 2,
  },
  optionText: {
    fontSize: 15,
    flex: 1,
  },
  hint: {
    fontSize: 13,
    textAlign: "center",
  },
});
