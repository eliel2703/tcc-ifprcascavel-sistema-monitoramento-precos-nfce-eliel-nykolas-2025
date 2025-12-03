

import { Ionicons } from "@expo/vector-icons";
import { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { Tabs } from "expo-router";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../../context/ThemeContext";
import { useConnectionNotifications } from "../../hooks/useConnectionNotifications";

function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { theme } = useTheme();
  const { pendingCount } = useConnectionNotifications();
  const insets = useSafeAreaInsets();
  const dropletAnimations = useRef(
    state.routes.map(() => new Animated.Value(0))
  ).current;

  useEffect(() => {
    dropletAnimations.forEach((anim, index) => {
      Animated.spring(anim, {
        toValue: state.index === index ? 1 : 0,
        useNativeDriver: true,
        tension: 50,
        friction: 7,
      }).start();
    });
  }, [state.index, dropletAnimations]);

  const handleTabPress = (index: number, isFocused: boolean) => {
    const event = navigation.emit({
      type: "tabPress",
      target: state.routes[index].key,
      canPreventDefault: true,
    });

    if (!isFocused && !event.defaultPrevented) {
      navigation.navigate(state.routes[index].name);
    }

    Animated.sequence([
      Animated.spring(dropletAnimations[index], {
        toValue: 1.2,
        useNativeDriver: true,
        tension: 100,
        friction: 5,
      }),
      Animated.spring(dropletAnimations[index], {
        toValue: 1,
        useNativeDriver: true,
        tension: 50,
        friction: 7,
      }),
    ]).start();
  };

  return (
    <View
      style={[
        styles.tabBarContainer,
        {
          backgroundColor: theme.background,
          paddingBottom:
            Platform.OS === "ios"
              ? Math.max(insets.bottom, 20)
              : Math.max(insets.bottom, 16),
        },
      ]}
    >
      <View
        style={[styles.tabBar, { backgroundColor: theme.backgroundSecondary }]}
      >
        {state.routes.map((route) => {
          const routeIndex = state.routes.findIndex(
            (r) => r.name === route.name
          );
          const { options } = descriptors[route.key];
          const isFocused = state.index === routeIndex;
          const isQRButton = route.name === "qrScreen";

          const dropletScale = dropletAnimations[routeIndex].interpolate({
            inputRange: [0, 1],
            outputRange: [0, 1],
          });

          const dropletOpacity = dropletAnimations[routeIndex].interpolate({
            inputRange: [0, 1],
            outputRange: [0, 0.15],
          });

          const iconScale = dropletAnimations[routeIndex].interpolate({
            inputRange: [0, 1],
            outputRange: [1, 1.1],
          });

          const iconColor = isFocused ? theme.primary : theme.textSecondary;
          const labelColor = isFocused ? theme.primary : theme.textSecondary;

          if (isQRButton) {
            return (
              <Pressable
                key={route.key}
                onPress={() => handleTabPress(routeIndex, isFocused)}
                style={styles.qrButtonWrapper}
              >
                <Animated.View
                  style={[
                    styles.qrButtonDroplet,
                    {
                      backgroundColor: theme.primary,
                      transform: [{ scale: dropletScale }],
                      opacity: dropletOpacity,
                    },
                  ]}
                />
                <Animated.View
                  style={[
                    styles.qrButton,
                    {
                      backgroundColor: theme.primary,
                      borderColor: theme.backgroundSecondary,
                      shadowColor: theme.primary,
                      transform: [{ scale: iconScale }],
                    },
                  ]}
                >
                  <Ionicons name="qr-code-outline" size={28} color="#FFFFFF" />
                </Animated.View>
              </Pressable>
            );
          }

          return (
            <Pressable
              key={route.key}
              onPress={() => handleTabPress(routeIndex, isFocused)}
              style={styles.tabItem}
            >
              {}
              <Animated.View
                style={[
                  styles.droplet,
                  {
                    backgroundColor: theme.primary,
                    transform: [{ scale: dropletScale }],
                    opacity: dropletOpacity,
                  },
                ]}
              />

              {}
              <Animated.View
                style={[
                  styles.iconContainer,
                  {
                    transform: [{ scale: iconScale }],
                  },
                ]}
              >
                {options.tabBarIcon?.({
                  focused: isFocused,
                  color: iconColor,
                  size: 24,
                })}

                {}
                {route.name === "profileScreen" && pendingCount > 0 && (
                  <View
                    style={[
                      styles.notificationBadge,
                      { backgroundColor: theme.error },
                    ]}
                  >
                    <Text style={styles.notificationBadgeText}>
                      {pendingCount > 9 ? "9+" : pendingCount}
                    </Text>
                  </View>
                )}
              </Animated.View>

              {}
              <Text
                style={[
                  styles.label,
                  {
                    color: labelColor,
                    fontWeight: isFocused ? "600" : "500",
                  },
                ]}
              >
                {options.title}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabLayout() {
  const { theme } = useTheme();

  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        animation: "none",
        lazy: false,
        sceneStyle: {
          backgroundColor: theme.background,
        },
      }}
    >
      <Tabs.Screen
        name="homeScreen"
        options={{
          title: "Início",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="listsScreen"
        options={{
          title: "Listas",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="list" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="qrScreen"
        options={{
          title: "",
          tabBarIcon: () => null,
        }}
      />
      <Tabs.Screen
        name="historyScreen"
        options={{
          title: "Histórico",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="time-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profileScreen"
        options={{
          title: "Perfil",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person-outline" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBarContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
  },
  tabBar: {
    flexDirection: "row",
    borderRadius: 24,
    height: 70,
    alignItems: "center",
    justifyContent: "space-evenly",
    paddingHorizontal: 4,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 0,
    borderTopWidth: 0,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    paddingHorizontal: 2,
    position: "relative",
  },
  droplet: {
    position: "absolute",
    width: 56,
    height: 56,
    borderRadius: 14,
    top: "50%",
    marginTop: -28,
  },
  iconContainer: {
    marginBottom: 3,
    zIndex: 1,
    position: "relative",
  },
  notificationBadge: {
    position: "absolute",
    top: -4,
    right: -8,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  notificationBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
  },
  label: {
    fontSize: 10,
    letterSpacing: 0.1,
    zIndex: 1,
  },
  qrButtonWrapper: {
    alignItems: "center",
    justifyContent: "center",
    width: 68,
    position: "relative",
  },
  qrButtonDroplet: {
    position: "absolute",
    width: 80,
    height: 80,
    borderRadius: 40,
    top: -40,
  },
  qrButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
    marginTop: -32,
    shadowOffset: {
      width: 0,
      height: 12,
    },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 12,
    borderWidth: 4,
  },
});
