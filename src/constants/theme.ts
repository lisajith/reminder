import "@/global.css";
import { Platform } from "react-native";

export const Colors = {
  light: {
    text: "#30243B",
    background: "#FFF9FD",
    backgroundElement: "#FFFFFF",
    backgroundSelected: "#F5EAF8",
    textSecondary: "#A69BAF",
    primary: "#A879D8",
    accent: "#F4A9CB",
    border: "#F0E6F2",
    success: "#82C9A7",
    warning: "#F4C477",
  },
  dark: {
    text: "#F9F1FC",
    background: "#191321",
    backgroundElement: "#251C30",
    backgroundSelected: "#49304D",
    textSecondary: "#B4A8BD",
    primary: "#C39AE8",
    accent: "#E9A4C8",
    border: "#3B3045",
    success: "#82C9A7",
    warning: "#F4C477",
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = {
  regular: "PlusJakartaSans_400Regular",
  medium: "PlusJakartaSans_500Medium",
  semiBold: "PlusJakartaSans_600SemiBold",
  bold: "PlusJakartaSans_700Bold",
  extraBold: "PlusJakartaSans_800ExtraBold",
  sans: "PlusJakartaSans_500Medium",
  serif: Platform.select({ ios: "ui-serif", default: "serif" }),
  rounded: "PlusJakartaSans_700Bold",
  mono: Platform.select({ ios: "ui-monospace", default: "monospace" }),
};

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset =
  Platform.select({
    ios: 50,
    android: 80,
  }) ?? 0;

export const MaxContentWidth = 800;
