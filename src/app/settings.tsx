import { LinearGradient } from "expo-linear-gradient";
import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import {
  ArrowLeft,
  Bell,
  Globe,
  Mail,
  Moon,
  Smartphone,
  Sun,
  User,
} from "lucide-react-native";
import { useState } from "react";
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Fonts } from "@/constants/theme";
import { useBabyFlow } from "@/context/BabyFlowContext";
import { ThemePreference } from "@/types/reminder";

export default function SettingsScreen() {
  const router = useRouter();
  const {
    userName,
    setUserName,
    themePref,
    setThemePref,
    theme,
    isDark,
    sendTestNotification,
  } = useBabyFlow();

  const [nameInput, setNameInput] = useState(userName);

  const handleSaveName = async () => {
    await setUserName(nameInput);
    Alert.alert(
      "Saved 😁",
      `Greeting updated to Hey, ${nameInput.trim() || "Baby"}!`,
    );
  };

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.background }]}
      edges={["top", "bottom"]}
    >
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      <ScrollView
        style={styles.container}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <ArrowLeft size={22} color={theme.text} />
          </Pressable>
          <Text style={[styles.title, { color: theme.text }]}>Settings</Text>
        </View>

        {/* 1. DISPLAY NAME */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.backgroundElement,
              borderColor: theme.border,
            },
          ]}
        >
          <View style={styles.cardHeader}>
            <User size={18} color={theme.primary} />
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              Your Display Name
            </Text>
          </View>
          <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
            Shown on your Home header (“Hey, {nameInput || "Baby"}! 😁”)
          </Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.backgroundSelected,
                color: theme.text,
              },
            ]}
            placeholder="Enter your name..."
            placeholderTextColor={theme.textSecondary}
            value={nameInput}
            onChangeText={setNameInput}
          />
          <Pressable
            style={[styles.saveBtn, { backgroundColor: theme.primary }]}
            onPress={handleSaveName}
          >
            <Text style={styles.saveBtnText}>Save Name</Text>
          </Pressable>
        </View>

        {/* 2. APPEARANCE (Day / Night / System) */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.backgroundElement,
              borderColor: theme.border,
            },
          ]}
        >
          <Text
            style={[styles.cardTitle, { color: theme.text, marginBottom: 4 }]}
          >
            Appearance & Theme
          </Text>
          <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
            Switch between Day mode, Night mode, or match your phone.
          </Text>

          <View style={styles.themeRow}>
            {[
              { key: "light", label: "Day", icon: Sun },
              { key: "dark", label: "Night", icon: Moon },
              { key: "system", label: "System", icon: Smartphone },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = themePref === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  style={[
                    styles.themeBtn,
                    {
                      backgroundColor: active
                        ? theme.primary
                        : theme.backgroundSelected,
                      borderColor: active ? theme.primary : theme.border,
                    },
                  ]}
                  onPress={() => setThemePref(opt.key as ThemePreference)}
                >
                  <Icon size={16} color={active ? "#FFFFFF" : theme.text} />
                  <Text
                    style={[
                      styles.themeBtnText,
                      { color: active ? "#FFFFFF" : theme.text },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* 3. MOBILE NOTIFICATIONS */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.backgroundElement,
              borderColor: theme.border,
            },
          ]}
        >
          <View style={styles.cardHeader}>
            <Bell size={18} color={theme.primary} />
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              Mobile Alerts
            </Text>
          </View>
          <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
            Scheduled tasks automatically trigger mobile alerts at your chosen
            time.
          </Text>
          <Pressable
            style={[styles.outlineBtn, { borderColor: theme.primary }]}
            onPress={sendTestNotification}
          >
            <Text style={[styles.outlineBtnText, { color: theme.primary }]}>
              Send Test Notification 🔔
            </Text>
          </Pressable>
        </View>

        {/* 4. CREATOR / ADMIN & CONTACT */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.backgroundElement,
              borderColor: theme.border,
            },
          ]}
        >
          <View style={styles.adminRow}>
            <LinearGradient
              colors={["#A879D8", "#E68AC4"]}
              style={styles.avatar}
            >
              <Image
                source={require("@/assets/images/creator-avatar.jpeg")}
                style={styles.avatarImage}
                resizeMode="cover"
              />
            </LinearGradient>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>
                Ajith Malle
              </Text>
              <Text style={[styles.adminRole, { color: theme.primary }]}>
                Creator & Admin • BabyFlow
              </Text>
            </View>
          </View>

          <Text
            style={[
              styles.cardSub,
              { color: theme.textSecondary, marginTop: 8 },
            ]}
          >
            Designed and built to keep everyday tasks effortless, aesthetic, and
            stress-free. Have feedback or ideas? Reach out anytime!
          </Text>

          <View style={styles.contactRow}>
            <Pressable
              style={[
                styles.contactBtn,
                { backgroundColor: theme.backgroundSelected },
              ]}
              onPress={() =>
                Linking.openURL("https://ajithmalleportfolio.vercel.app/")
              }
            >
              <Globe size={15} color={theme.primary} />
              <Text style={[styles.contactText, { color: theme.text }]}>
                Portfolio
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.contactBtn,
                { backgroundColor: theme.backgroundSelected },
              ]}
              onPress={() =>
                Linking.openURL(
                  "mailto:ajithkumarmalle@gmail.com?subject=BabyFlow%20Feedback",
                )
              }
            >
              <Mail size={15} color={theme.primary} />
              <Text style={[styles.contactText, { color: theme.text }]}>
                Contact Admin
              </Text>
            </Pressable>
          </View>

          <View style={[styles.versionRow, { borderTopColor: theme.border }]}>
            <Text style={[styles.versionLabel, { color: theme.textSecondary }]}>
              BabyFlow App Version
            </Text>
            <Text style={[styles.versionValue, { color: theme.text }]}>
              v1.0.0
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 8 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 14,
  },
  backBtn: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 20, fontFamily: Fonts.extraBold },
  card: {
    borderRadius: 22,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 5,
  },
  cardTitle: { fontSize: 15.5, fontFamily: Fonts.bold },
  cardSub: {
    fontSize: 12.5,
    fontFamily: Fonts.regular,
    marginBottom: 12,
    lineHeight: 18,
  },
  input: {
    borderRadius: 13,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14.5,
    fontFamily: Fonts.bold,
    marginBottom: 10,
  },
  saveBtn: {
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: "center",
  },
  saveBtnText: { color: "#FFFFFF", fontSize: 14.5, fontFamily: Fonts.bold },
  themeRow: { flexDirection: "row", gap: 9 },
  themeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
  },
  themeBtnText: { fontSize: 13, fontFamily: Fonts.bold },
  outlineBtn: {
    borderWidth: 1.5,
    borderRadius: 14,
    paddingVertical: 11,
    alignItems: "center",
  },
  outlineBtnText: { fontSize: 13.5, fontFamily: Fonts.bold },
  adminRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  avatarText: { color: "#FFFFFF", fontSize: 16, fontFamily: Fonts.extraBold },
  adminRole: { fontSize: 12, fontFamily: Fonts.semiBold, marginTop: 1 },
  contactRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
    marginBottom: 14,
  },
  contactBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 10,
    borderRadius: 13,
  },
  contactText: { fontSize: 13, fontFamily: Fonts.bold },
  versionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 12,
    borderTopWidth: 1,
  },
  versionLabel: { fontSize: 12.5, fontFamily: Fonts.medium },
  versionValue: { fontSize: 13, fontFamily: Fonts.extraBold },
});
