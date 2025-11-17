import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import "react-native-reanimated";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { initializeDatabase } from "@/db/init";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Animated, View } from "react-native";

export const unstable_settings = {
  anchor: "(tabs)",
};

export default function RootLayout() {
  const [loading, setLoading] = useState(true);
  const colorScheme = useColorScheme();

  useEffect(() => {
    initializeDatabase().catch((error) => {
      console.error("Failed to initialize database:", error);
    });
  }, []);

  const fadeAnim = new Animated.Value(0);

  useEffect(() => {
    const startApp = async () => {
      try {
        // Initialize DB or any other async tasks
        await initializeDatabase();

        // Animate logo fade-in
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 3000,
          useNativeDriver: true,
        }).start(async () => {
          // Hide native splash screen
          await SplashScreen.hideAsync();

          // Set loading to false to render main app
          setLoading(false);
        });
      } catch (error) {
        console.error("Error initializing app:", error);
        setLoading(false); // fallback to avoid blocking app
      }
    };

    startApp();
  }, []);

  return (
    <SafeAreaProvider>
      <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
        {loading && (
          <View
            style={{
              flex: 1,
              flexDirection: "column",
              justifyContent: "center",
              alignItems: "center",
              backgroundColor: "#ffffff"
            }}
          >
            <>
              <Animated.Image
                source={require("../assets/images/splash-icon.png")} // your logo
                style={{
                  width: 300,
                  height: 300,
                  opacity: fadeAnim,
                  alignSelf: "center",
                }}
              />
            </>
          </View>
        )}
        {!loading && (
          <>
            <Stack>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen
                name="product/[id]"
                options={{
                  presentation: "card",
                  title: "Product Details",
                }}
              />
              <Stack.Screen
                name="sale/[id]"
                options={{
                  presentation: "card",
                  title: "Sale Details",
                }}
              />
              <Stack.Screen
                name="new-sale"
                options={{
                  presentation: "modal",
                  title: "New Sale",
                }}
              />
              <Stack.Screen
                name="new-product"
                options={{
                  presentation: "modal",
                  title: "New Product",
                }}
              />
              <Stack.Screen
                name="new-stock-record"
                options={{
                  presentation: "modal",
                  title: "New Stock Record",
                }}
              />
            </Stack>
            <StatusBar style="light" backgroundColor="#ffffff" />
          </>
        )}
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
