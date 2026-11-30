import { Stack } from "expo-router";

export default function AppTabs() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: "fade" }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="calendar" />
      <Stack.Screen name="reminder-detail" />
      <Stack.Screen name="settings" />
      <Stack.Screen name="search" />
    </Stack>
  );
}
