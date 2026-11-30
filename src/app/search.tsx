import { useRouter } from "expo-router";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Mic,
} from "lucide-react-native";
import { useEffect, useMemo, useState } from "react";
import {
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { Fonts } from "@/constants/theme";
import { useBabyFlow } from "@/context/BabyFlowContext";

export default function SearchScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { activeReminders, theme, isDark, toggleReminderComplete } =
    useBabyFlow();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(true);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const safeBottomGap = Math.max(insets.bottom, 16) + 12;

  useEffect(() => {
    const s1 = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow",
      (e) => setKeyboardHeight(e.endCoordinates.height),
    );
    const s2 = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide",
      () => setKeyboardHeight(0),
    );
    return () => {
      s1.remove();
      s2.remove();
    };
  }, []);

  const results = useMemo(() => {
    return activeReminders.filter((r) => {
      const matchesText =
        !query.trim() ||
        r.title.toLowerCase().includes(query.toLowerCase()) ||
        (r.place && r.place.toLowerCase().includes(query.toLowerCase()));

      if (!matchesText) return false;
      if (filter === "Completed") return r.completed;
      if (filter === "Important") return r.important;
      if (filter === "Place") return Boolean(r.place);
      if (filter === "Photos") return Boolean(r.photoUri);
      return true;
    });
  }, [activeReminders, query, filter]);

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.background }]}
      edges={["top", "bottom"]}
    >
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      <View style={styles.container}>
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <ArrowLeft size={22} color={theme.text} />
          </Pressable>
          <Text style={[styles.title, { color: theme.text }]}>Search</Text>
        </View>

        <View style={styles.filterHeader}>
          <Text style={[styles.filterLabel, { color: theme.textSecondary }]}>
            Filters
          </Text>
          <Pressable onPress={() => setExpanded((v) => !v)}>
            {expanded ? (
              <ChevronUp size={18} color={theme.textSecondary} />
            ) : (
              <ChevronDown size={18} color={theme.textSecondary} />
            )}
          </Pressable>
        </View>

        {expanded && (
          <View
            style={[
              styles.filterBox,
              {
                backgroundColor: theme.backgroundElement,
                borderColor: theme.border,
              },
            ]}
          >
            {["Completed", "Important", "Place", "Photos"].map((pill) => {
              const active = filter === pill;
              return (
                <Pressable
                  key={pill}
                  style={[
                    styles.pill,
                    {
                      borderColor: theme.border,
                      backgroundColor: theme.backgroundElement,
                    },
                    active && {
                      backgroundColor: theme.primary,
                      borderColor: theme.primary,
                    },
                  ]}
                  onPress={() => setFilter(active ? null : pill)}
                >
                  <Text
                    style={[
                      styles.pillText,
                      { color: theme.text },
                      active && { color: "#FFFFFF" },
                    ]}
                  >
                    {pill}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingTop: 12, paddingBottom: 24 }}
        >
          {results.map((item) => (
            <Pressable
              key={item.id}
              onPress={() =>
                router.push({
                  pathname: "/reminder-detail",
                  params: { id: String(item.id) },
                })
              }
              style={[
                styles.card,
                {
                  backgroundColor: theme.backgroundElement,
                  borderColor: theme.border,
                },
              ]}
            >
              <Pressable
                style={styles.checkBtn}
                onPress={() => toggleReminderComplete(item.id)}
              >
                <View
                  style={[
                    styles.circle,
                    item.completed && {
                      backgroundColor: theme.primary,
                      borderColor: theme.primary,
                    },
                  ]}
                >
                  {item.completed && (
                    <Check size={13} color="#FFFFFF" strokeWidth={3} />
                  )}
                </View>
              </Pressable>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.cardTitle,
                    { color: theme.text },
                    item.completed && {
                      textDecorationLine: "line-through",
                      color: theme.textSecondary,
                    },
                  ]}
                >
                  {item.title}
                </Text>
                <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                  {item.noAlert
                    ? "No alert"
                    : `${item.date} ${item.time}`.trim()}
                </Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>

        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: theme.backgroundElement,
              borderColor: theme.border,
              marginBottom:
                keyboardHeight > 0 ? keyboardHeight + 16 : safeBottomGap,
            },
          ]}
        >
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Search reminders..."
            placeholderTextColor={theme.textSecondary}
            value={query}
            onChangeText={setQuery}
            autoFocus
          />
          <Mic size={20} color={theme.text} />
        </View>
      </View>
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
  title: { fontSize: 19, fontFamily: Fonts.extraBold },
  filterHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 4,
    marginBottom: 8,
  },
  filterLabel: { fontSize: 13, fontFamily: Fonts.bold },
  filterBox: {
    borderRadius: 21,
    padding: 12,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
    borderWidth: 1,
  },
  pill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
  },
  pillText: { fontSize: 12.5, fontFamily: Fonts.semiBold },
  card: {
    minHeight: 68,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 12,
    marginBottom: 9,
    borderWidth: 1,
  },
  checkBtn: { paddingRight: 13 },
  circle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.8,
    borderColor: "#C5BCCE",
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: { fontSize: 15.5, fontFamily: Fonts.semiBold },
  cardSub: { fontSize: 12, fontFamily: Fonts.medium, marginTop: 3 },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 26,
    paddingHorizontal: 16,
    height: 48,
    gap: 8,
    borderWidth: 1,
    elevation: 4,
  },
  searchInput: { flex: 1, fontSize: 14.5, fontFamily: Fonts.medium },
});
