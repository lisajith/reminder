import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import {
  ArrowLeft,
  Bell,
  BellOff,
  CalendarClock,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock3,
  Image as ImageIcon,
  ListChecks,
  MapPin,
  Mic,
  Minus,
  MoreVertical,
  Plus,
  Repeat,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  Keyboard,
  LayoutAnimation,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  UIManager,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { Fonts } from "@/constants/theme";
import { useBabyFlow } from "@/context/BabyFlowContext";
import {
  formatLongDate,
  formatMonthShort,
  formatShortDate,
  formatShortTime,
  Reminder,
  SortField,
  SortOrder,
  SubItem,
  toIsoDate,
} from "@/types/reminder";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type ActiveDrawer = "none" | "datetime" | "category";

const startOfDay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());

const topCards = [
  { label: "Today", icon: CalendarDays, color: "#F17E91", bg: "#FDECF0" },
  { label: "Scheduled", icon: Clock3, color: "#68B5F0", bg: "#EAF4FE" },
  { label: "Important", icon: Star, color: "#EBC346", bg: "#FDF8E6" },
  { label: "Place", icon: MapPin, color: "#4FC3BF", bg: "#E7F8F7" },
  { label: "No alert", icon: BellOff, color: "#9B82E8", bg: "#F2EEFC" },
  { label: "Completed", icon: CircleCheck, color: "#9A9AA3", bg: "#F1F1F4" },
];

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    activeReminders,
    recycledReminders,
    userName,
    setUserName,
    welcomeModalOpen,
    setWelcomeModalOpen,
    customCategories,
    addCustomCategory,
    deleteCustomCategory,
    theme,
    isDark,
    addReminder,
    toggleReminderComplete,
    toggleSubItem,
    toggleStar,
    moveToRecycleBin,
    restoreFromBin,
    deleteForever,
    emptyRecycleBin,
    clearCompletedToBin,
  } = useBabyFlow();

  const [nameInput, setNameInput] = useState(userName);
  const [newCategoryInput, setNewCategoryInput] = useState("");
  const [inlineNewCatInput, setInlineNewCatInput] = useState("");
  const [addingInlineCat, setAddingInlineCat] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  // Voice state
  const [isListening, setIsListening] = useState(false);
  const [voiceFallbackModal, setVoiceFallbackModal] = useState(false);
  const [voiceDraftText, setVoiceDraftText] = useState("");

  // Samsung-style delayed completion fade
  const [pendingIds, setPendingIds] = useState<number[]>([]);
  const fadeMap = useRef<Record<number, Animated.Value>>({}).current;
  const timersMap = useRef<Record<number, ReturnType<typeof setTimeout>>>(
    {},
  ).current;

  // Modals & Menus
  const [categoriesModalOpen, setCategoriesModalOpen] = useState(false);
  const [recycleBinOpen, setRecycleBinOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sortMenuOpen, setSortMenuOpen] = useState(false);

  // Morphing Add Reminder Bar
  const [isAddExpanded, setIsAddExpanded] = useState(false);
  const [activeDrawer, setActiveDrawer] = useState<ActiveDrawer>("none");
  const [newTitle, setNewTitle] = useState("");
  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());
  const [selectedTime, setSelectedTime] = useState<Date | null>(null);
  const [repeatOption, setRepeatOption] = useState<string>("Don't repeat");
  const [calendarMonthCursor, setCalendarMonthCursor] = useState<Date>(
    new Date(),
  );
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [newImportant, setNewImportant] = useState(false);
  const [newPlace, setNewPlace] = useState("");
  const [fetchingLocation, setFetchingLocation] = useState(false);
  const [newPhotoUri, setNewPhotoUri] = useState<string | undefined>(undefined);
  const [newCategoryName, setNewCategoryName] =
    useState<string>("My reminders");
  const [newSubItems, setNewSubItems] = useState<SubItem[]>([]);

  // Sort & Filter
  const [sortField, setSortField] = useState<SortField>("alert");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const now = new Date();
  const todayIso = toIsoDate(now);
  const tomorrowDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
  );
  const tomorrowIso = toIsoDate(tomorrowDate);
  const todayLabel = formatShortDate(now);

  const safeBottomGap = Math.max(insets.bottom, 16) + 12;

  const getFadeAnim = (id: number) => {
    if (!fadeMap[id]) {
      fadeMap[id] = new Animated.Value(1);
    }
    return fadeMap[id];
  };

  useEffect(() => {
    const s1 = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow",
      (e) => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setKeyboardHeight(e.endCoordinates.height);
      },
    );
    const s2 = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide",
      () => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setKeyboardHeight(0);
      },
    );
    return () => {
      s1.remove();
      s2.remove();
    };
  }, []);

  const isReminderPast = useCallback((r: Reminder) => {
    if (r.completed || r.noAlert) return false;
    const currentNow = new Date();
    if (r.hasTime) return r.timestamp < currentNow.getTime();
    if (r.hasDate && r.isoDate) return r.isoDate < toIsoDate(currentNow);
    return false;
  }, []);

  const counts = useMemo(
    () => ({
      Today: activeReminders.filter(
        (r) =>
          (r.isoDate === todayIso || r.date === todayLabel) &&
          !r.completed &&
          !r.noAlert,
      ).length,
      Scheduled: activeReminders.filter((r) => !r.completed && !r.noAlert)
        .length,
      Important: activeReminders.filter((r) => r.important && !r.completed)
        .length,
      Place: activeReminders.filter((r) => Boolean(r.place) && !r.completed)
        .length,
      "No alert": activeReminders.filter(
        (r) => Boolean(r.noAlert) && !r.completed,
      ).length,
      Completed: activeReminders.filter((r) => r.completed).length,
    }),
    [activeReminders, todayIso, todayLabel],
  );

  const visibleReminders = useMemo(() => {
    const filtered = activeReminders.filter((r) => {
      const isPending = pendingIds.includes(r.id);
      const isToday = r.isoDate === todayIso || r.date === todayLabel;
      if (selectedCategory === "All") return !r.completed || isPending;
      if (selectedCategory === "Today")
        return isToday && !r.noAlert && (!r.completed || isPending);
      if (selectedCategory === "Scheduled")
        return (!r.completed || isPending) && !r.noAlert;
      if (selectedCategory === "Important")
        return r.important && (!r.completed || isPending);
      if (selectedCategory === "Place")
        return Boolean(r.place) && (!r.completed || isPending);
      if (selectedCategory === "No alert")
        return Boolean(r.noAlert) && (!r.completed || isPending);
      if (selectedCategory === "Completed") return r.completed;
      return (
        (r.categoryName || "My reminders") === selectedCategory &&
        (!r.completed || isPending)
      );
    });

    return [...filtered].sort((a, b) => {
      let comparison = 0;
      if (sortField === "title") comparison = a.title.localeCompare(b.title);
      else if (sortField === "modified") comparison = a.createdAt - b.createdAt;
      else comparison = a.timestamp - b.timestamp;
      return sortOrder === "asc" ? comparison : -comparison;
    });
  }, [
    activeReminders,
    selectedCategory,
    todayIso,
    todayLabel,
    sortField,
    sortOrder,
    pendingIds,
  ]);

  const groupedSections = useMemo(() => {
    if (selectedCategory === "Completed") {
      return visibleReminders.length > 0
        ? [{ heading: "Completed", items: visibleReminders }]
        : [];
    }

    const buckets: Record<string, Reminder[]> = {};
    const orderKeys: string[] = [];
    const todayStart = startOfDay(new Date()).getTime();
    const dayMs = 24 * 60 * 60 * 1000;

    visibleReminders.forEach((item) => {
      let key = item.monthKey || "Dec";

      if (item.noAlert) {
        key = "No alert";
      } else if (isReminderPast(item)) {
        key = "Past";
      } else if (item.isoDate === todayIso || item.date === todayLabel) {
        key = "Today";
      } else if (item.isoDate === tomorrowIso) {
        key = "Tomorrow";
      } else if (item.isoDate) {
        const [y, m, d] = item.isoDate.split("-").map(Number);
        const itemDayStart = new Date(y, m - 1, d).getTime();
        const diffDays = Math.round((itemDayStart - todayStart) / dayMs);
        if (diffDays > 1 && diffDays <= 7) {
          key = "Next 7 days";
        } else {
          key = item.monthKey || formatMonthShort(new Date(y, m - 1, d));
        }
      }

      if (!buckets[key]) {
        buckets[key] = [];
        orderKeys.push(key);
      }
      buckets[key].push(item);
    });

    const fixedPriority = ["Past", "Today", "Tomorrow", "Next 7 days"];
    const middleMonths = orderKeys.filter(
      (k) => !fixedPriority.includes(k) && k !== "No alert",
    );

    const sortedHeadings = [
      ...fixedPriority.filter((k) => buckets[k]?.length > 0),
      ...middleMonths,
      ...(buckets["No alert"]?.length > 0 ? ["No alert"] : []),
    ];

    return sortedHeadings.map((h) => ({ heading: h, items: buckets[h] }));
  }, [
    visibleReminders,
    selectedCategory,
    todayIso,
    tomorrowIso,
    todayLabel,
    isReminderPast,
  ]);

  const getCardScheduleLabel = (r: Reminder) => {
    if (r.noAlert) return "";
    const hasD = r.hasDate !== undefined ? r.hasDate : Boolean(r.date);
    const hasT =
      r.hasTime !== undefined
        ? r.hasTime
        : Boolean(r.time && r.time !== "No alert");

    const isToday = r.isoDate === todayIso || r.date === todayLabel;
    const isTomorrow = r.isoDate === tomorrowIso;

    if (hasD && !hasT) {
      if (isToday) return "All day";
      if (isTomorrow) return "Tomorrow";
      return r.date;
    }
    if (!hasD && hasT) return r.time;
    if (hasD && hasT) {
      if (isToday && !isReminderPast(r)) return r.time;
      return `${r.date}, ${r.time}`;
    }
    return "";
  };

  const handleToggleComplete = (id: number) => {
    const target = activeReminders.find((r) => r.id === id);
    if (!target) return;

    if (pendingIds.includes(id)) {
      if (timersMap[id]) clearTimeout(timersMap[id]);
      delete timersMap[id];
      setPendingIds((prev) => prev.filter((item) => item !== id));
      Animated.timing(getFadeAnim(id), {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }).start();
      return;
    }

    if (target.completed) {
      getFadeAnim(id).setValue(1);
      toggleReminderComplete(id);
      return;
    }

    setPendingIds((prev) => [...prev, id]);
    Animated.timing(getFadeAnim(id), {
      toValue: 0.15,
      duration: 2100,
      useNativeDriver: true,
    }).start();

    timersMap[id] = setTimeout(() => {
      toggleReminderComplete(id);
      setPendingIds((prev) => prev.filter((item) => item !== id));
      getFadeAnim(id).setValue(1);
      delete timersMap[id];
    }, 2150);
  };

  const expandAddBar = (prefillTitle?: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    if (prefillTitle !== undefined) setNewTitle(prefillTitle);
    setSelectedDate(new Date());
    setCalendarMonthCursor(new Date());
    setIsAddExpanded(true);
  };

  const collapseAddBar = () => {
    Keyboard.dismiss();
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setNewTitle("");
    setSelectedDate(new Date());
    setSelectedTime(null);
    setRepeatOption("Don't repeat");
    setShowTimePicker(false);
    setNewImportant(false);
    setNewPlace("");
    setNewPhotoUri(undefined);
    setNewCategoryName("My reminders");
    setNewSubItems([]);
    setActiveDrawer("none");
    setAddingInlineCat(false);
    setIsAddExpanded(false);
  };

  const startVoiceInput = () => {
    setVoiceDraftText("");
    setVoiceFallbackModal(true);
  };

  const onTimeChange = (event: DateTimePickerEvent, time?: Date) => {
    if (Platform.OS === "android") setShowTimePicker(false);
    if (event.type === "set" && time) setSelectedTime(time);
  };

  const fetchCurrentGpsLocation = async () => {
    if (newPlace) {
      setNewPlace("");
      return;
    }
    try {
      setFetchingLocation(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Location Permission Needed",
          "Allow GPS permission so BabyFlow can tag your current place.",
        );
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const geocode = await Location.reverseGeocodeAsync({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      });
      if (geocode.length > 0) {
        const g = geocode[0];
        setNewPlace(
          g.name || g.street || g.district || g.city || "Current Location",
        );
      }
    } catch {
      Alert.alert("GPS Unavailable", "Could not detect current location.");
    } finally {
      setFetchingLocation(false);
    }
  };

  const pickPhotoVibe = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      setNewPhotoUri(result.assets[0].uri);
    }
  };

  const addInlineItemRow = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setNewSubItems((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random()}`, text: "", done: false },
    ]);
  };

  const handleSaveReminder = async () => {
    const cleanSubItems = newSubItems
      .map((s) => ({ ...s, text: s.text.trim() }))
      .filter((s) => s.text.length > 0);

    const finalTitle =
      newTitle.trim() || (cleanSubItems.length > 0 ? "My reminder" : "");
    if (!finalTitle) return;

    const hasDate = selectedDate !== null;
    const hasTime = selectedTime !== null;
    const isNoAlert = !hasDate && !hasTime;

    const baseDate = selectedDate ? new Date(selectedDate) : new Date();
    if (selectedTime) {
      baseDate.setHours(
        selectedTime.getHours(),
        selectedTime.getMinutes(),
        0,
        0,
      );
    } else {
      baseDate.setHours(9, 0, 0, 0);
    }

    await addReminder({
      title: finalTitle,
      date: hasDate ? formatShortDate(baseDate) : "",
      isoDate: hasDate ? toIsoDate(baseDate) : "",
      monthKey: hasDate ? formatMonthShort(baseDate) : "",
      time: hasTime ? formatShortTime(selectedTime) : "",
      hasDate,
      hasTime,
      timestamp: isNoAlert ? Number.MAX_SAFE_INTEGER : baseDate.getTime(),
      important: newImportant,
      completed: false,
      deleted: false,
      place: newPlace.trim() || undefined,
      noAlert: isNoAlert,
      repeat: repeatOption !== "Don't repeat" ? repeatOption : undefined,
      photoUri: newPhotoUri,
      categoryName: newCategoryName,
      subItems: cleanSubItems.length > 0 ? cleanSubItems : undefined,
    });

    collapseAddBar();
    setSelectedCategory("All");
  };

  const calendarDays = useMemo(() => {
    const year = calendarMonthCursor.getFullYear();
    const month = calendarMonthCursor.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: (Date | null)[] = [];
    for (let i = 0; i < firstDayIndex; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(new Date(year, month, d));
    }
    return cells;
  }, [calendarMonthCursor]);

  const setQuickRelativeDate = (daysToAdd: number) => {
    const d = new Date();
    d.setDate(d.getDate() + daysToAdd);
    setSelectedDate(d);
    setCalendarMonthCursor(d);
  };

  const suggestedPillLabel = useMemo(() => {
    if (!selectedDate && !selectedTime) return "";
    const parts: string[] = [];
    if (selectedDate) {
      const iso = toIsoDate(selectedDate);
      if (iso === todayIso) {
        parts.push(`Today, ${formatShortDate(selectedDate).split(", ")[1]}`);
      } else {
        parts.push(formatShortDate(selectedDate));
      }
    }
    if (selectedTime) {
      parts.push(formatShortTime(selectedTime));
    }
    return parts.join(", ");
  }, [selectedDate, selectedTime, todayIso]);

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.background }]}
      edges={["top", "bottom"]}
    >
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      <View style={styles.container}>
        {/* HEADER */}
        <View style={styles.header}>
          <Pressable
            onPress={() => router.push("/settings")}
            style={styles.greetingWrapper}
          >
            <LinearGradient
              colors={["#A879D8", "#E68AC4"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.vibeBadgeGradient}
            >
              <Sparkles size={10} color="#FFFFFF" />
              <Text style={styles.vibeBadgeText}>BabyFlow</Text>
            </LinearGradient>

            <Text style={[styles.heading, { color: theme.text }]}>
              Hey,{" "}
              <Text style={[styles.headingAccent, { color: theme.primary }]}>
                {userName}! 😁
              </Text>
            </Text>
          </Pressable>

          <View style={styles.headerActions}>
            <Pressable
              style={styles.headerIcon}
              onPress={() => router.push("/search")}
            >
              <Search size={22} color={theme.text} strokeWidth={2.1} />
            </Pressable>
            <Pressable
              style={styles.headerIcon}
              onPress={() => setMenuOpen(true)}
            >
              <MoreVertical size={22} color={theme.text} strokeWidth={2.1} />
              <View
                style={[styles.menuDot, { backgroundColor: theme.accent }]}
              />
            </Pressable>
          </View>
        </View>

        {/* TOP 2-TAB SWITCHER */}
        <View
          style={[
            styles.topNavBar,
            { backgroundColor: theme.backgroundSelected },
          ]}
        >
          <Pressable
            style={[
              styles.navPill,
              styles.navPillActive,
              { backgroundColor: theme.backgroundElement },
            ]}
          >
            <Text style={[styles.navPillText, { color: theme.text }]}>
              Home
            </Text>
          </Pressable>
          <Pressable
            style={styles.navPill}
            onPress={() => router.push("/calendar")}
          >
            <Text style={[styles.navPillText, { color: theme.textSecondary }]}>
              Calendar
            </Text>
          </Pressable>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: safeBottomGap + 76 }}
        >
          {/* 3x2 CATEGORY GRID */}
          <View style={styles.categoryGrid}>
            {topCards.map((item) => {
              const Icon = item.icon;
              const isSelected = selectedCategory === item.label;
              return (
                <Pressable
                  key={item.label}
                  style={[
                    styles.categoryCard,
                    {
                      backgroundColor: theme.backgroundElement,
                      borderColor: theme.border,
                    },
                    isSelected && {
                      borderColor: theme.primary,
                      borderWidth: 1.8,
                      backgroundColor: theme.backgroundSelected,
                    },
                  ]}
                  onPress={() =>
                    setSelectedCategory(isSelected ? "All" : item.label)
                  }
                >
                  <View
                    style={[
                      styles.iconCircle,
                      {
                        backgroundColor: isDark
                          ? "rgba(255,255,255,0.08)"
                          : item.bg,
                      },
                    ]}
                  >
                    <Icon
                      size={17}
                      color={item.color}
                      fill={item.label === "Important" ? item.color : "none"}
                    />
                  </View>
                  <View style={styles.categoryBottom}>
                    <Text
                      style={[
                        styles.categoryLabel,
                        { color: theme.textSecondary },
                      ]}
                      numberOfLines={1}
                    >
                      {item.label}
                    </Text>
                    <Text style={[styles.categoryCount, { color: theme.text }]}>
                      {counts[item.label as keyof typeof counts]}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          {selectedCategory !== "All" && (
            <View style={styles.filterBanner}>
              <Text
                style={[
                  styles.filterBannerTitle,
                  { color: theme.textSecondary },
                ]}
              >
                Category: {selectedCategory}
              </Text>
              <Pressable onPress={() => setSelectedCategory("All")}>
                <Text
                  style={[styles.resetFilterText, { color: theme.primary }]}
                >
                  Show all
                </Text>
              </Pressable>
            </View>
          )}

          {groupedSections.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                {
                  backgroundColor: theme.backgroundElement,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                Nothing here yet
              </Text>
              <Text
                style={[styles.emptySubtitle, { color: theme.textSecondary }]}
              >
                Tap Add reminder below to create a task or checklist.
              </Text>
            </View>
          ) : (
            groupedSections.map((group) => (
              <View key={group.heading}>
                <Text
                  style={[
                    styles.monthHeading,
                    { color: theme.text },
                    group.heading === "No alert" && styles.noAlertSectionTitle,
                  ]}
                >
                  {group.heading}
                </Text>

                {group.items.map((reminder) => {
                  const isPending = pendingIds.includes(reminder.id);
                  const isChecked = reminder.completed || isPending;
                  const past = isReminderPast(reminder);
                  const scheduleLabel = getCardScheduleLabel(reminder);

                  return (
                    <Animated.View
                      key={reminder.id}
                      needsOffscreenAlphaCompositing
                      style={[
                        styles.reminderCard,
                        {
                          backgroundColor: theme.backgroundElement,
                          borderColor: theme.border,
                        },
                        isPending && styles.reminderCardFading,
                        { opacity: getFadeAnim(reminder.id) },
                      ]}
                    >
                      {/* Tap card to open Samsung View & Edit screen! */}
                      <Pressable
                        onPress={() =>
                          router.push({
                            pathname: "/reminder-detail",
                            params: { id: String(reminder.id) },
                          })
                        }
                        onLongPress={() => {
                          Alert.alert(
                            "Move to Recycle bin?",
                            "Restore anytime from 3 dots → Recycle bin.",
                            [
                              { text: "Cancel", style: "cancel" },
                              {
                                text: "Delete",
                                style: "destructive",
                                onPress: () => moveToRecycleBin(reminder.id),
                              },
                            ],
                          );
                        }}
                        style={styles.reminderCardInner}
                      >
                        <Pressable
                          style={styles.checkButton}
                          onPress={() => handleToggleComplete(reminder.id)}
                        >
                          <View
                            style={[
                              styles.checkCircle,
                              { borderColor: theme.textSecondary },
                              isChecked && {
                                backgroundColor: theme.primary,
                                borderColor: theme.primary,
                              },
                            ]}
                          >
                            {isChecked && (
                              <Check
                                size={13}
                                color="#FFFFFF"
                                strokeWidth={3}
                              />
                            )}
                          </View>
                        </Pressable>

                        <View style={styles.reminderContent}>
                          <Text
                            style={[
                              styles.reminderTitle,
                              { color: theme.text },
                              isChecked && {
                                textDecorationLine: "line-through",
                                color: theme.textSecondary,
                              },
                            ]}
                          >
                            {reminder.title}
                          </Text>

                          {reminder.subItems &&
                            reminder.subItems.length > 0 && (
                              <View style={styles.cardSubList}>
                                {reminder.subItems.map((sub) => (
                                  <Pressable
                                    key={sub.id}
                                    style={styles.cardSubRow}
                                    onPress={() =>
                                      toggleSubItem(reminder.id, sub.id)
                                    }
                                  >
                                    <View
                                      style={[
                                        styles.subCircleCheck,
                                        sub.done && styles.subCircleCheckDone,
                                      ]}
                                    >
                                      {sub.done && (
                                        <Check
                                          size={9}
                                          color="#FFFFFF"
                                          strokeWidth={3}
                                        />
                                      )}
                                    </View>
                                    <Text
                                      style={[
                                        styles.cardSubText,
                                        { color: theme.textSecondary },
                                        sub.done && styles.completedSubText,
                                      ]}
                                    >
                                      {sub.text}
                                    </Text>
                                  </Pressable>
                                ))}
                              </View>
                            )}

                          {(scheduleLabel || reminder.place) && (
                            <View style={styles.metaRow}>
                              {scheduleLabel ? (
                                <Text
                                  style={[
                                    styles.reminderDate,
                                    { color: theme.textSecondary },
                                    past && styles.pastDateRedText,
                                  ]}
                                >
                                  {scheduleLabel}
                                </Text>
                              ) : null}

                              {reminder.place ? (
                                <View style={styles.placeTag}>
                                  <MapPin size={10} color="#3AAFA9" />
                                  <Text style={styles.placeTagText}>
                                    {reminder.place}
                                  </Text>
                                </View>
                              ) : null}
                            </View>
                          )}

                          {reminder.photoUri ? (
                            <Image
                              source={{ uri: reminder.photoUri }}
                              style={styles.cardPhotoPreview}
                            />
                          ) : null}
                        </View>

                        <Pressable
                          hitSlop={10}
                          onPress={() => toggleStar(reminder.id)}
                          style={styles.starBtn}
                        >
                          <Star
                            size={18}
                            color={
                              reminder.important
                                ? "#EBC346"
                                : theme.textSecondary
                            }
                            fill={reminder.important ? "#EBC346" : "none"}
                          />
                        </Pressable>
                      </Pressable>
                    </Animated.View>
                  );
                })}
              </View>
            ))
          )}
        </ScrollView>

        {isAddExpanded && (
          <Pressable
            style={styles.inlineDismissOverlay}
            onPress={collapseAddBar}
          />
        )}

        {/* FLOATING ADD REMINDER BAR */}
        {!isAddExpanded ? (
          <Pressable
            style={[
              styles.addBar,
              {
                bottom: safeBottomGap,
                backgroundColor: theme.backgroundElement,
                borderColor: theme.border,
              },
            ]}
            onPress={() => expandAddBar()}
          >
            <Text
              style={[styles.addPlaceholder, { color: theme.textSecondary }]}
            >
              {isListening ? "Listening..." : "Add reminder"}
            </Text>
            <Pressable hitSlop={14} onPress={startVoiceInput}>
              <Mic
                size={20}
                color={isListening ? "#E05263" : theme.text}
                strokeWidth={2.1}
              />
            </Pressable>
          </Pressable>
        ) : (
          <View
            style={[
              styles.expandedAddCard,
              {
                bottom:
                  keyboardHeight > 0 ? keyboardHeight + 20 : safeBottomGap,
                backgroundColor: theme.backgroundElement,
                borderColor: theme.border,
              },
            ]}
          >
            <Pressable style={styles.dragHandleArea} onPress={collapseAddBar}>
              <View style={styles.dragHandle} />
            </Pressable>

            <View style={styles.sheetInputRow}>
              <TextInput
                style={[styles.sheetTextInput, { color: theme.text }]}
                placeholder="Add reminder"
                placeholderTextColor={theme.textSecondary}
                value={newTitle}
                onChangeText={setNewTitle}
                autoFocus
                returnKeyType="done"
              />
              <Pressable
                hitSlop={6}
                onPress={() => setNewImportant((v) => !v)}
                style={{ paddingRight: 4 }}
              >
                <Star
                  size={20}
                  color={newImportant ? "#EBC346" : theme.textSecondary}
                  fill={newImportant ? "#EBC346" : "none"}
                />
              </Pressable>
              <Pressable
                style={[
                  styles.sheetSubmitBtn,
                  { backgroundColor: theme.primary },
                  !newTitle.trim() &&
                    newSubItems.every((s) => !s.text.trim()) &&
                    styles.sheetSubmitBtnDisabled,
                ]}
                onPress={handleSaveReminder}
              >
                <Check size={18} color="#FFFFFF" strokeWidth={2.8} />
              </Pressable>
            </View>

            {newSubItems.length > 0 && (
              <ScrollView
                style={{ maxHeight: 120 }}
                keyboardShouldPersistTaps="handled"
              >
                {newSubItems.map((item) => (
                  <View key={item.id} style={styles.inlineChecklistRow}>
                    <View style={styles.inlineItemCircle} />
                    <TextInput
                      style={[styles.inlineItemInput, { color: theme.text }]}
                      placeholder="Item"
                      placeholderTextColor={theme.textSecondary}
                      value={item.text}
                      onChangeText={(txt) =>
                        setNewSubItems((prev) =>
                          prev.map((s) =>
                            s.id === item.id ? { ...s, text: txt } : s,
                          ),
                        )
                      }
                      onSubmitEditing={addInlineItemRow}
                      autoFocus
                    />
                    <Pressable
                      hitSlop={8}
                      onPress={() =>
                        setNewSubItems((prev) =>
                          prev.filter((s) => s.id !== item.id),
                        )
                      }
                      style={styles.inlineRemoveCircle}
                    >
                      <X size={11} color="#7A7085" strokeWidth={2.5} />
                    </Pressable>
                  </View>
                ))}
              </ScrollView>
            )}

            <View style={styles.activePillsRow}>
              {suggestedPillLabel ? (
                <View
                  style={[
                    styles.samsungSuggestedPill,
                    { backgroundColor: theme.backgroundSelected },
                  ]}
                >
                  <Pressable
                    onPress={() => {
                      Keyboard.dismiss();
                      setActiveDrawer("datetime");
                    }}
                  >
                    <Text
                      style={[
                        styles.samsungSuggestedPillText,
                        { color: theme.text },
                      ]}
                    >
                      {suggestedPillLabel}
                    </Text>
                  </Pressable>
                  <Pressable
                    hitSlop={8}
                    style={styles.minusCircleBtn}
                    onPress={() => {
                      setSelectedDate(null);
                      setSelectedTime(null);
                    }}
                  >
                    <Minus size={11} color="#E05263" strokeWidth={3} />
                  </Pressable>
                </View>
              ) : (
                <Pressable
                  style={[
                    styles.metaChip,
                    { backgroundColor: theme.backgroundSelected },
                  ]}
                  onPress={() => setSelectedDate(new Date())}
                >
                  <Text
                    style={[
                      styles.metaChipText,
                      { color: theme.textSecondary },
                    ]}
                  >
                    No alert • + Add date
                  </Text>
                </Pressable>
              )}

              {newPlace ? (
                <View style={[styles.metaChip, { backgroundColor: "#E4F7F6" }]}>
                  <MapPin size={11} color="#2B9E99" />
                  <Text style={[styles.metaChipText, { color: "#1E7874" }]}>
                    {newPlace}
                  </Text>
                </View>
              ) : null}

              {newCategoryName !== "My reminders" && (
                <View
                  style={[
                    styles.metaChip,
                    { backgroundColor: theme.backgroundSelected },
                  ]}
                >
                  <Text style={[styles.metaChipText, { color: theme.primary }]}>
                    {newCategoryName}
                  </Text>
                </View>
              )}
            </View>

            {newPhotoUri && (
              <View style={styles.sheetPhotoWrap}>
                <Image
                  source={{ uri: newPhotoUri }}
                  style={styles.sheetPhotoThumb}
                />
                <Pressable
                  style={styles.removePhotoBtn}
                  onPress={() => setNewPhotoUri(undefined)}
                >
                  <X size={13} color="#FFFFFF" />
                </Pressable>
              </View>
            )}

            <View style={styles.sheetIconsRow}>
              <Pressable
                style={[
                  styles.circleActionBtn,
                  { backgroundColor: theme.backgroundSelected },
                ]}
                onPress={addInlineItemRow}
              >
                <CircleCheck
                  size={19}
                  color={
                    newSubItems.length > 0 ? theme.primary : theme.textSecondary
                  }
                />
              </Pressable>

              <Pressable
                style={[
                  styles.circleActionBtn,
                  { backgroundColor: theme.backgroundSelected },
                ]}
                onPress={() => {
                  Keyboard.dismiss();
                  setActiveDrawer((d) =>
                    d === "datetime" ? "none" : "datetime",
                  );
                }}
              >
                <CalendarClock
                  size={19}
                  color={
                    activeDrawer === "datetime"
                      ? theme.primary
                      : theme.textSecondary
                  }
                />
              </Pressable>

              <Pressable
                style={[
                  styles.circleActionBtn,
                  { backgroundColor: theme.backgroundSelected },
                ]}
                onPress={fetchCurrentGpsLocation}
              >
                {fetchingLocation ? (
                  <ActivityIndicator size="small" color={theme.primary} />
                ) : (
                  <MapPin
                    size={19}
                    color={newPlace ? "#3AAFA9" : theme.textSecondary}
                  />
                )}
              </Pressable>

              <Pressable
                style={[
                  styles.circleActionBtn,
                  { backgroundColor: theme.backgroundSelected },
                ]}
                onPress={pickPhotoVibe}
              >
                <ImageIcon
                  size={19}
                  color={newPhotoUri ? theme.primary : theme.textSecondary}
                />
              </Pressable>

              <Pressable
                style={[
                  styles.circleActionBtn,
                  { backgroundColor: theme.backgroundSelected },
                ]}
                onPress={() => {
                  Keyboard.dismiss();
                  setActiveDrawer((d) =>
                    d === "category" ? "none" : "category",
                  );
                }}
              >
                <ListChecks
                  size={19}
                  color={
                    activeDrawer === "category"
                      ? theme.primary
                      : theme.textSecondary
                  }
                />
              </Pressable>
            </View>

            {activeDrawer === "datetime" && (
              <View
                style={[styles.drawerSection, { borderTopColor: theme.border }]}
              >
                <View
                  style={[
                    styles.samsungDateTimeTabs,
                    { backgroundColor: theme.backgroundSelected },
                  ]}
                >
                  <View
                    style={[
                      styles.dtTabActive,
                      { backgroundColor: theme.backgroundElement },
                    ]}
                  >
                    <View style={styles.dtTabHeaderRow}>
                      <Text
                        style={[styles.dtTabTitleActive, { color: theme.text }]}
                      >
                        Date
                      </Text>
                      {selectedDate && (
                        <Pressable
                          hitSlop={8}
                          style={styles.minusCircleBtnSmall}
                          onPress={() => setSelectedDate(null)}
                        >
                          <Minus size={10} color="#E05263" strokeWidth={3} />
                        </Pressable>
                      )}
                    </View>
                    <Text
                      style={[styles.dtTabSubActive, { color: theme.primary }]}
                    >
                      {selectedDate ? formatLongDate(selectedDate) : "No date"}
                    </Text>
                  </View>

                  <Pressable
                    style={styles.dtTabInactive}
                    onPress={() => setShowTimePicker(true)}
                  >
                    <View style={styles.dtTabHeaderRow}>
                      <Text
                        style={[
                          styles.dtTabTitleInactive,
                          { color: theme.textSecondary },
                        ]}
                      >
                        Time
                      </Text>
                      {selectedTime && (
                        <Pressable
                          hitSlop={8}
                          style={styles.minusCircleBtnSmall}
                          onPress={() => setSelectedTime(null)}
                        >
                          <Minus size={10} color="#E05263" strokeWidth={3} />
                        </Pressable>
                      )}
                    </View>
                    <Text
                      style={[
                        styles.dtTabSubInactive,
                        { color: theme.textSecondary },
                      ]}
                    >
                      {selectedTime
                        ? formatShortTime(selectedTime)
                        : "Set time"}
                    </Text>
                  </Pressable>
                </View>

                <View style={styles.miniCalHeader}>
                  <Pressable
                    hitSlop={10}
                    onPress={() =>
                      setCalendarMonthCursor(
                        new Date(
                          calendarMonthCursor.getFullYear(),
                          calendarMonthCursor.getMonth() - 1,
                          1,
                        ),
                      )
                    }
                  >
                    <ChevronLeft size={19} color={theme.text} />
                  </Pressable>

                  <Text
                    style={[styles.miniCalMonthTitle, { color: theme.text }]}
                  >
                    {calendarMonthCursor.toLocaleDateString("en-US", {
                      month: "long",
                      year: "numeric",
                    })}
                  </Text>

                  <Pressable
                    hitSlop={10}
                    onPress={() =>
                      setCalendarMonthCursor(
                        new Date(
                          calendarMonthCursor.getFullYear(),
                          calendarMonthCursor.getMonth() + 1,
                          1,
                        ),
                      )
                    }
                  >
                    <ChevronRight size={19} color={theme.text} />
                  </Pressable>
                </View>

                <View style={styles.weekRow}>
                  {["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"].map(
                    (w, i) => (
                      <Text
                        key={w}
                        style={[
                          styles.weekDayLabel,
                          i === 0 && { color: "#E86F9A" },
                        ]}
                      >
                        {w}
                      </Text>
                    ),
                  )}
                </View>

                <View style={styles.miniCalGrid}>
                  {calendarDays.map((dayObj, idx) => {
                    if (!dayObj) {
                      return <View key={`e-${idx}`} style={styles.calCell} />;
                    }
                    const iso = toIsoDate(dayObj);
                    const activeIso = selectedDate
                      ? toIsoDate(selectedDate)
                      : "";
                    const isSelected = iso === activeIso;
                    const isSunday = dayObj.getDay() === 0;

                    return (
                      <Pressable
                        key={iso}
                        style={styles.calCell}
                        onPress={() => setSelectedDate(dayObj)}
                      >
                        <View
                          style={[
                            styles.calDayCircle,
                            isSelected && { backgroundColor: theme.primary },
                          ]}
                        >
                          <Text
                            style={[
                              styles.calDayText,
                              { color: theme.text },
                              isSunday && { color: "#E86F9A" },
                              isSelected && styles.calDayTextSelected,
                            ]}
                          >
                            {dayObj.getDate()}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.quickDateChipsRow}
                >
                  <Pressable
                    style={[
                      styles.quickDateChip,
                      {
                        borderColor: theme.border,
                        backgroundColor: theme.backgroundSelected,
                      },
                    ]}
                    onPress={() => setQuickRelativeDate(1)}
                  >
                    <Text
                      style={[styles.quickDateChipText, { color: theme.text }]}
                    >
                      Tomorrow
                    </Text>
                  </Pressable>
                  <Pressable
                    style={[
                      styles.quickDateChip,
                      {
                        borderColor: theme.border,
                        backgroundColor: theme.backgroundSelected,
                      },
                    ]}
                    onPress={() => setQuickRelativeDate(3)}
                  >
                    <Text
                      style={[styles.quickDateChipText, { color: theme.text }]}
                    >
                      3 days from now
                    </Text>
                  </Pressable>
                  <Pressable
                    style={[
                      styles.quickDateChip,
                      {
                        borderColor: theme.border,
                        backgroundColor: theme.backgroundSelected,
                      },
                    ]}
                    onPress={() => setQuickRelativeDate(7)}
                  >
                    <Text
                      style={[styles.quickDateChipText, { color: theme.text }]}
                    >
                      1 week from now
                    </Text>
                  </Pressable>
                </ScrollView>

                <Pressable
                  style={styles.repeatMiniRow}
                  onPress={() => {
                    const opts = [
                      "Don't repeat",
                      "Every day",
                      "Every week",
                      "Every month",
                    ];
                    setRepeatOption(
                      opts[(opts.indexOf(repeatOption) + 1) % opts.length],
                    );
                  }}
                >
                  <Repeat size={15} color={theme.textSecondary} />
                  <Text
                    style={[
                      styles.repeatMiniText,
                      { color: theme.textSecondary },
                    ]}
                  >
                    {repeatOption}
                  </Text>
                </Pressable>

                <View
                  style={[
                    styles.dtFooterBtns,
                    { borderTopColor: theme.border },
                  ]}
                >
                  <Pressable
                    style={styles.dtFooterBtn}
                    onPress={() => {
                      setSelectedDate(null);
                      setSelectedTime(null);
                      setActiveDrawer("none");
                    }}
                  >
                    <Text
                      style={[
                        styles.dtCancelText,
                        { color: theme.textSecondary },
                      ]}
                    >
                      Clear all
                    </Text>
                  </Pressable>
                  <View style={styles.dtVerticalSep} />
                  <Pressable
                    style={styles.dtFooterBtn}
                    onPress={() => setActiveDrawer("none")}
                  >
                    <Text style={[styles.dtDoneText, { color: theme.primary }]}>
                      Done
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}

            {activeDrawer === "category" && (
              <View
                style={[styles.drawerSection, { borderTopColor: theme.border }]}
              >
                {customCategories.map((cat) => {
                  const selected = newCategoryName === cat;
                  const catCount = activeReminders.filter(
                    (r) =>
                      (r.categoryName || "My reminders") === cat &&
                      !r.completed,
                  ).length;

                  return (
                    <Pressable
                      key={cat}
                      style={styles.drawerRow}
                      onPress={() => setNewCategoryName(cat)}
                    >
                      <View
                        style={[
                          styles.radioOuter,
                          selected && { borderColor: theme.primary },
                        ]}
                      >
                        {selected && (
                          <View
                            style={[
                              styles.radioInner,
                              { backgroundColor: theme.primary },
                            ]}
                          />
                        )}
                      </View>
                      <Bell size={17} color={theme.primary} />
                      <Text
                        style={[styles.drawerRowText, { color: theme.text }]}
                      >
                        {cat}
                      </Text>
                      <Text
                        style={[
                          styles.drawerCountText,
                          { color: theme.textSecondary },
                        ]}
                      >
                        {catCount}
                      </Text>
                    </Pressable>
                  );
                })}

                <View style={styles.drawerDivider} />

                {!addingInlineCat ? (
                  <Pressable
                    style={styles.drawerRow}
                    onPress={() => setAddingInlineCat(true)}
                  >
                    <Plus size={18} color={theme.textSecondary} />
                    <Text style={[styles.drawerRowText, { color: theme.text }]}>
                      Add category
                    </Text>
                  </Pressable>
                ) : (
                  <View style={styles.drawerRow}>
                    <Plus size={18} color={theme.primary} />
                    <TextInput
                      style={[styles.inlineCatInput, { color: theme.text }]}
                      placeholder="Category name..."
                      placeholderTextColor={theme.textSecondary}
                      value={inlineNewCatInput}
                      onChangeText={setInlineNewCatInput}
                      onSubmitEditing={() => {
                        addCustomCategory(inlineNewCatInput);
                        setNewCategoryName(inlineNewCatInput.trim());
                        setInlineNewCatInput("");
                        setAddingInlineCat(false);
                      }}
                      autoFocus
                    />
                    <Pressable
                      style={[
                        styles.subAddMiniBtn,
                        { backgroundColor: theme.primary },
                      ]}
                      onPress={() => {
                        addCustomCategory(inlineNewCatInput);
                        setNewCategoryName(inlineNewCatInput.trim());
                        setInlineNewCatInput("");
                        setAddingInlineCat(false);
                      }}
                    >
                      <Text style={styles.subAddMiniText}>Save</Text>
                    </Pressable>
                  </View>
                )}
              </View>
            )}

            {showTimePicker && (
              <DateTimePicker
                value={selectedTime || new Date()}
                mode="time"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                onChange={onTimeChange}
              />
            )}
          </View>
        )}

        {/* VOICE FALLBACK MODAL */}
        <Modal
          visible={voiceFallbackModal}
          transparent
          animationType="fade"
          onRequestClose={() => setVoiceFallbackModal(false)}
        >
          <View style={styles.nameModalBackdrop}>
            <View
              style={[
                styles.nameModalCard,
                { backgroundColor: theme.backgroundElement },
              ]}
            >
              <View
                style={[
                  styles.voicePulseCircle,
                  { backgroundColor: theme.backgroundSelected },
                ]}
              >
                <Mic size={26} color={theme.primary} />
              </View>
              <Text style={[styles.nameModalTitle, { color: theme.text }]}>
                Voice Reminder 🎙️
              </Text>
              <Text
                style={[styles.nameModalSub, { color: theme.textSecondary }]}
              >
                Tap the microphone key on your keyboard below to speak your
                reminder!
              </Text>
              <TextInput
                style={[
                  styles.nameTextInput,
                  {
                    backgroundColor: theme.backgroundSelected,
                    color: theme.text,
                  },
                ]}
                placeholder="Speak or type here..."
                placeholderTextColor={theme.textSecondary}
                value={voiceDraftText}
                onChangeText={setVoiceDraftText}
                autoFocus
              />
              <Pressable
                style={[styles.nameSaveBtn, { backgroundColor: theme.primary }]}
                onPress={() => {
                  const text = voiceDraftText.trim();
                  setVoiceFallbackModal(false);
                  expandAddBar(text);
                }}
              >
                <Text style={styles.nameSaveBtnText}>Continue</Text>
              </Pressable>
            </View>
          </View>
        </Modal>

        {/* THREE-DOT MENU */}
        <Modal
          visible={menuOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setMenuOpen(false)}
        >
          <Pressable
            style={styles.menuBackdrop}
            onPress={() => setMenuOpen(false)}
          >
            <View
              style={[
                styles.menuCard,
                { backgroundColor: theme.backgroundElement },
              ]}
            >
              <Pressable
                style={styles.menuItem}
                onPress={() => {
                  setMenuOpen(false);
                  setSortMenuOpen(true);
                }}
              >
                <Text style={[styles.menuText, { color: theme.text }]}>
                  Sort by
                </Text>
              </Pressable>

              <Pressable
                style={styles.menuItem}
                onPress={() => {
                  setMenuOpen(false);
                  setCategoriesModalOpen(true);
                }}
              >
                <Text style={[styles.menuText, { color: theme.text }]}>
                  Manage categories
                </Text>
              </Pressable>

              <Pressable
                style={styles.menuItem}
                onPress={() => {
                  setMenuOpen(false);
                  setRecycleBinOpen(true);
                }}
              >
                <Text style={[styles.menuText, { color: theme.text }]}>
                  Recycle bin ({recycledReminders.length})
                </Text>
              </Pressable>

              <Pressable
                style={styles.menuItem}
                onPress={() => {
                  clearCompletedToBin();
                  setMenuOpen(false);
                }}
              >
                <Text style={[styles.menuText, { color: "#D65A76" }]}>
                  Clear completed
                </Text>
              </Pressable>

              <View
                style={[styles.menuDivider, { backgroundColor: theme.border }]}
              />

              <Pressable
                style={styles.menuItem}
                onPress={() => {
                  setMenuOpen(false);
                  router.push("/settings");
                }}
              >
                <View style={styles.settingsRow}>
                  <Text style={[styles.menuText, { color: theme.text }]}>
                    Settings
                  </Text>
                  <View
                    style={[
                      styles.inlineDot,
                      { backgroundColor: theme.accent },
                    ]}
                  />
                </View>
              </Pressable>
            </View>
          </Pressable>
        </Modal>

        {/* MANAGE CATEGORIES MODAL */}
        <Modal
          visible={categoriesModalOpen}
          animationType="slide"
          onRequestClose={() => setCategoriesModalOpen(false)}
        >
          <SafeAreaView
            style={[styles.safe, { backgroundColor: theme.background }]}
            edges={["top", "bottom"]}
          >
            <View style={styles.settingsContainer}>
              <View style={styles.searchTopBar}>
                <Pressable
                  onPress={() => setCategoriesModalOpen(false)}
                  style={styles.backBtn}
                >
                  <ArrowLeft size={22} color={theme.text} />
                </Pressable>
                <Text style={[styles.searchScreenTitle, { color: theme.text }]}>
                  Manage categories
                </Text>
              </View>

              <View
                style={[
                  styles.settingsCard,
                  {
                    backgroundColor: theme.backgroundElement,
                    borderColor: theme.border,
                  },
                ]}
              >
                {customCategories.map((cat) => {
                  const catCount = activeReminders.filter(
                    (r) =>
                      (r.categoryName || "My reminders") === cat &&
                      !r.completed,
                  ).length;

                  return (
                    <Pressable
                      key={cat}
                      style={styles.catListRow}
                      onPress={() => {
                        setSelectedCategory(cat);
                        setCategoriesModalOpen(false);
                      }}
                    >
                      <View style={styles.catListLeft}>
                        <Bell size={18} color={theme.primary} />
                        <Text
                          style={[styles.catListTitle, { color: theme.text }]}
                        >
                          {cat}
                        </Text>
                      </View>
                      <View style={styles.catListRight}>
                        <Text
                          style={[
                            styles.catListCount,
                            { color: theme.textSecondary },
                          ]}
                        >
                          {catCount}
                        </Text>
                        {cat !== "My reminders" && (
                          <Pressable
                            hitSlop={8}
                            onPress={() => {
                              deleteCustomCategory(cat);
                              if (selectedCategory === cat)
                                setSelectedCategory("All");
                            }}
                          >
                            <Trash2 size={16} color="#D65A76" />
                          </Pressable>
                        )}
                      </View>
                    </Pressable>
                  );
                })}

                <View
                  style={[
                    styles.menuDivider,
                    { backgroundColor: theme.border },
                  ]}
                />

                <View style={styles.addCatRow}>
                  <Plus size={18} color={theme.primary} />
                  <TextInput
                    style={[styles.addCatInput, { color: theme.text }]}
                    placeholder="Add category..."
                    placeholderTextColor={theme.textSecondary}
                    value={newCategoryInput}
                    onChangeText={setNewCategoryInput}
                    onSubmitEditing={() => {
                      addCustomCategory(newCategoryInput);
                      setNewCategoryInput("");
                    }}
                  />
                  {newCategoryInput.trim().length > 0 && (
                    <Pressable
                      style={[
                        styles.subAddMiniBtn,
                        { backgroundColor: theme.primary },
                      ]}
                      onPress={() => {
                        addCustomCategory(newCategoryInput);
                        setNewCategoryInput("");
                      }}
                    >
                      <Text style={styles.subAddMiniText}>Add</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            </View>
          </SafeAreaView>
        </Modal>

        {/* SORT BY POPUP */}
        <Modal
          visible={sortMenuOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setSortMenuOpen(false)}
        >
          <Pressable
            style={styles.menuBackdrop}
            onPress={() => setSortMenuOpen(false)}
          >
            <View
              style={[
                styles.menuCard,
                { backgroundColor: theme.backgroundElement },
              ]}
            >
              {[
                { key: "alert", label: "Alert time" },
                { key: "modified", label: "Date modified" },
                { key: "title", label: "Title" },
              ].map((opt) => {
                const active = sortField === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    style={styles.sortRow}
                    onPress={() => {
                      setSortField(opt.key as SortField);
                      setSortMenuOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.menuText,
                        { color: theme.text },
                        active && { color: theme.primary },
                      ]}
                    >
                      {opt.label}
                    </Text>
                    {active && <Check size={16} color={theme.primary} />}
                  </Pressable>
                );
              })}

              <View
                style={[styles.menuDivider, { backgroundColor: theme.border }]}
              />

              {[
                { key: "asc", label: "Ascending" },
                { key: "desc", label: "Descending" },
              ].map((ord) => {
                const active = sortOrder === ord.key;
                return (
                  <Pressable
                    key={ord.key}
                    style={styles.sortRow}
                    onPress={() => {
                      setSortOrder(ord.key as SortOrder);
                      setSortMenuOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.menuText,
                        { color: theme.text },
                        active && { color: theme.primary },
                      ]}
                    >
                      {ord.label}
                    </Text>
                    {active && <Check size={16} color={theme.primary} />}
                  </Pressable>
                );
              })}
            </View>
          </Pressable>
        </Modal>

        {/* RECYCLE BIN MODAL */}
        <Modal
          visible={recycleBinOpen}
          animationType="slide"
          onRequestClose={() => setRecycleBinOpen(false)}
        >
          <SafeAreaView
            style={[styles.safe, { backgroundColor: theme.background }]}
            edges={["top", "bottom"]}
          >
            <View style={styles.settingsContainer}>
              <View style={styles.binTopRow}>
                <View style={styles.searchTopBar}>
                  <Pressable
                    onPress={() => setRecycleBinOpen(false)}
                    style={styles.backBtn}
                  >
                    <ArrowLeft size={22} color={theme.text} />
                  </Pressable>
                  <Text
                    style={[styles.searchScreenTitle, { color: theme.text }]}
                  >
                    Recycle bin
                  </Text>
                </View>
                {recycledReminders.length > 0 && (
                  <Pressable onPress={emptyRecycleBin}>
                    <Text style={styles.emptyBinText}>Empty</Text>
                  </Pressable>
                )}
              </View>

              <ScrollView>
                {recycledReminders.length === 0 ? (
                  <View
                    style={[
                      styles.emptyCard,
                      {
                        backgroundColor: theme.backgroundElement,
                        borderColor: theme.border,
                      },
                    ]}
                  >
                    <Text style={[styles.emptyTitle, { color: theme.text }]}>
                      Recycle bin is empty
                    </Text>
                    <Text
                      style={[
                        styles.emptySubtitle,
                        { color: theme.textSecondary },
                      ]}
                    >
                      Deleted reminders stay here until you empty the bin.
                    </Text>
                  </View>
                ) : (
                  recycledReminders.map((item) => (
                    <View
                      key={item.id}
                      style={[
                        styles.binItemCard,
                        {
                          backgroundColor: theme.backgroundElement,
                          borderColor: theme.border,
                        },
                      ]}
                    >
                      <View style={styles.reminderContent}>
                        <Text
                          style={[styles.reminderTitle, { color: theme.text }]}
                        >
                          {item.title}
                        </Text>
                        <Text
                          style={[
                            styles.reminderDate,
                            { color: theme.textSecondary },
                          ]}
                        >
                          {getCardScheduleLabel(item) || "No alert"}
                        </Text>
                      </View>
                      <Pressable
                        style={styles.binActionBtn}
                        onPress={() => restoreFromBin(item.id)}
                      >
                        <RotateCcw size={18} color={theme.primary} />
                      </Pressable>
                      <Pressable
                        style={styles.binActionBtn}
                        onPress={() => deleteForever(item.id)}
                      >
                        <Trash2 size={18} color="#D65A76" />
                      </Pressable>
                    </View>
                  ))
                )}
              </ScrollView>
            </View>
          </SafeAreaView>
        </Modal>

        {/* FIRST-TIME WELCOME NAME PROMPT */}
        <Modal
          visible={welcomeModalOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setWelcomeModalOpen(false)}
        >
          <View style={styles.nameModalBackdrop}>
            <View
              style={[
                styles.nameModalCard,
                { backgroundColor: theme.backgroundElement },
              ]}
            >
              <Text style={[styles.nameModalTitle, { color: theme.text }]}>
                Welcome to BabyFlow 😁
              </Text>
              <Text
                style={[styles.nameModalSub, { color: theme.textSecondary }]}
              >
                What should we call you?
              </Text>
              <TextInput
                style={[
                  styles.nameTextInput,
                  {
                    backgroundColor: theme.backgroundSelected,
                    color: theme.text,
                  },
                ]}
                placeholder="Enter your name..."
                placeholderTextColor={theme.textSecondary}
                value={nameInput}
                onChangeText={setNameInput}
                autoFocus
              />
              <Pressable
                style={[styles.nameSaveBtn, { backgroundColor: theme.primary }]}
                onPress={async () => {
                  await setUserName(nameInput);
                  setWelcomeModalOpen(false);
                }}
              >
                <Text style={styles.nameSaveBtnText}>Continue</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 15 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 6,
    paddingBottom: 10,
  },
  greetingWrapper: { flex: 1 },
  vibeBadgeGradient: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 5,
    marginBottom: 5,
    elevation: 2,
  },
  vibeBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontFamily: Fonts.extraBold,
    letterSpacing: 1.2,
  },
  heading: {
    fontSize: 27,
    fontFamily: Fonts.extraBold,
    letterSpacing: -0.5,
  },
  headingAccent: {
    fontFamily: Fonts.extraBold,
  },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 2 },
  headerIcon: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  menuDot: {
    position: "absolute",
    right: 6,
    top: 6,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  topNavBar: {
    flexDirection: "row",
    borderRadius: 16,
    padding: 3,
    marginBottom: 13,
  },
  navPill: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 13,
    alignItems: "center",
  },
  navPillActive: {
    elevation: 1,
  },
  navPillText: {
    fontSize: 12,
    fontFamily: Fonts.bold,
  },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 9,
  },
  categoryCard: {
    width: "31.8%",
    height: 90,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 10,
    justifyContent: "space-between",
    elevation: 1,
  },
  iconCircle: {
    width: 27,
    height: 27,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryBottom: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  categoryLabel: {
    fontSize: 10.5,
    fontFamily: Fonts.semiBold,
    flexShrink: 1,
    marginRight: 2,
  },
  categoryCount: {
    fontSize: 16,
    fontFamily: Fonts.extraBold,
  },
  filterBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 14,
    paddingHorizontal: 6,
  },
  filterBannerTitle: { fontSize: 12.5, fontFamily: Fonts.bold },
  resetFilterText: { fontSize: 12.5, fontFamily: Fonts.bold },
  monthHeading: {
    fontSize: 15,
    fontFamily: Fonts.extraBold,
    marginTop: 20,
    marginBottom: 10,
    marginLeft: 12,
  },
  noAlertSectionTitle: { color: "#8E8699" },
  reminderCard: {
    borderRadius: 21,
    marginBottom: 9,
    borderWidth: 1,
    elevation: 1,
  },
  reminderCardFading: {
    elevation: 0,
    shadowOpacity: 0,
  },
  reminderCardInner: {
    minHeight: 70,
    flexDirection: "row",
    alignItems: "flex-start",
    paddingHorizontal: 15,
    paddingVertical: 15,
  },
  binItemCard: {
    minHeight: 70,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 21,
    paddingHorizontal: 15,
    paddingVertical: 12,
    marginBottom: 9,
    borderWidth: 1,
  },
  checkButton: { paddingRight: 13, paddingTop: 1 },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.8,
    borderColor: "#C5BCCE",
    alignItems: "center",
    justifyContent: "center",
  },
  reminderContent: { flex: 1 },
  reminderTitle: {
    fontSize: 15.5,
    fontFamily: Fonts.semiBold,
    lineHeight: 22,
  },
  cardSubList: { marginTop: 8, gap: 7 },
  cardSubRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  subCircleCheck: {
    width: 15,
    height: 15,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: "#B7AEBF",
    alignItems: "center",
    justifyContent: "center",
  },
  subCircleCheckDone: {
    backgroundColor: "#A59FAE",
    borderColor: "#A59FAE",
  },
  cardSubText: { fontSize: 13.5, fontFamily: Fonts.medium },
  completedSubText: { textDecorationLine: "line-through", opacity: 0.6 },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 7,
    marginTop: 7,
  },
  reminderDate: { fontSize: 12.5, fontFamily: Fonts.medium },
  pastDateRedText: { color: "#E05263", fontFamily: Fonts.semiBold },
  placeTag: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E7F8F7",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 9,
    gap: 3,
  },
  placeTagText: { color: "#2C9691", fontSize: 10.5, fontFamily: Fonts.bold },
  cardPhotoPreview: {
    width: "100%",
    height: 105,
    borderRadius: 12,
    marginTop: 8,
  },
  starBtn: { paddingLeft: 8, paddingTop: 2 },
  emptyCard: {
    borderRadius: 21,
    alignItems: "center",
    padding: 24,
    marginTop: 18,
    borderWidth: 1,
  },
  emptyTitle: { fontFamily: Fonts.bold, fontSize: 14.5 },
  emptySubtitle: {
    fontSize: 12,
    fontFamily: Fonts.regular,
    marginTop: 4,
    textAlign: "center",
  },
  addBar: {
    position: "absolute",
    alignSelf: "center",
    width: "68%",
    height: 50,
    borderRadius: 26,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    elevation: 6,
  },
  addPlaceholder: { fontSize: 14.5, fontFamily: Fonts.medium },
  inlineDismissOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(25, 16, 36, 0.25)",
    zIndex: 10,
  },
  expandedAddCard: {
    position: "absolute",
    left: 12,
    right: 12,
    borderRadius: 26,
    paddingHorizontal: 18,
    paddingBottom: 14,
    paddingTop: 6,
    zIndex: 20,
    borderWidth: 1,
    elevation: 14,
  },
  dragHandleArea: { paddingVertical: 6, alignItems: "center" },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#DCD5E5",
  },
  sheetInputRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  sheetTextInput: {
    flex: 1,
    fontSize: 17,
    fontFamily: Fonts.semiBold,
    paddingVertical: 6,
  },
  sheetSubmitBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  sheetSubmitBtnDisabled: { opacity: 0.45 },
  inlineChecklistRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 5,
    paddingLeft: 2,
    gap: 10,
  },
  inlineItemCircle: {
    width: 17,
    height: 17,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: "#B7AEBF",
  },
  inlineItemInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: Fonts.medium,
    paddingVertical: 2,
  },
  inlineRemoveCircle: {
    width: 19,
    height: 19,
    borderRadius: 10,
    borderWidth: 1.3,
    borderColor: "#8C8296",
    alignItems: "center",
    justifyContent: "center",
  },
  activePillsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 7,
    marginTop: 8,
  },
  samsungSuggestedPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 12,
    paddingRight: 8,
    paddingVertical: 6,
    borderRadius: 18,
    gap: 8,
  },
  samsungSuggestedPillText: { fontSize: 12.5, fontFamily: Fonts.semiBold },
  minusCircleBtn: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  minusCircleBtnSmall: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#FDECF0",
    alignItems: "center",
    justifyContent: "center",
  },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  metaChipText: { fontSize: 11.5, fontFamily: Fonts.bold },
  sheetPhotoWrap: {
    marginTop: 8,
    alignSelf: "flex-start",
    position: "relative",
  },
  sheetPhotoThumb: { width: 64, height: 64, borderRadius: 12 },
  removePhotoBtn: {
    position: "absolute",
    top: -6,
    right: -6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#30243B",
    alignItems: "center",
    justifyContent: "center",
  },
  sheetIconsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
    paddingHorizontal: 4,
  },
  circleActionBtn: {
    width: 41,
    height: 41,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  drawerSection: { marginTop: 12, paddingTop: 10, borderTopWidth: 1 },
  samsungDateTimeTabs: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 22,
    padding: 3,
    marginBottom: 10,
  },
  dtTabActive: {
    flex: 1,
    borderRadius: 19,
    paddingVertical: 7,
    alignItems: "center",
    elevation: 1,
  },
  dtTabInactive: { flex: 1, paddingVertical: 7, alignItems: "center" },
  dtTabHeaderRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  dtTabTitleActive: { fontSize: 13.5, fontFamily: Fonts.bold },
  dtTabSubActive: { fontSize: 11, fontFamily: Fonts.semiBold, marginTop: 1 },
  dtTabTitleInactive: { fontSize: 13.5, fontFamily: Fonts.semiBold },
  dtTabSubInactive: { fontSize: 11, fontFamily: Fonts.medium, marginTop: 1 },
  miniCalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    marginBottom: 6,
  },
  miniCalMonthTitle: { fontSize: 14, fontFamily: Fonts.bold },
  weekRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 4,
  },
  weekDayLabel: {
    width: "14.2%",
    textAlign: "center",
    fontSize: 10,
    fontFamily: Fonts.bold,
    color: "#7E7588",
  },
  miniCalGrid: { flexDirection: "row", flexWrap: "wrap" },
  calCell: {
    width: "14.28%",
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  calDayCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  calDayText: { fontSize: 12.5, fontFamily: Fonts.semiBold },
  calDayTextSelected: { color: "#FFFFFF", fontFamily: Fonts.bold },
  quickDateChipsRow: { gap: 8, paddingVertical: 8 },
  quickDateChip: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  quickDateChipText: { fontSize: 11.5, fontFamily: Fonts.semiBold },
  repeatMiniRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  repeatMiniText: { fontSize: 12.5, fontFamily: Fonts.medium },
  dtFooterBtns: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
    borderTopWidth: 1,
    paddingTop: 8,
  },
  dtFooterBtn: { flex: 1, alignItems: "center", paddingVertical: 6 },
  dtVerticalSep: { width: 1, height: 18, backgroundColor: "#E0D7EA" },
  dtCancelText: { fontSize: 14, fontFamily: Fonts.bold },
  dtDoneText: { fontSize: 14, fontFamily: Fonts.extraBold },
  drawerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    gap: 12,
  },
  drawerRowText: { flex: 1, fontSize: 14.5, fontFamily: Fonts.medium },
  drawerCountText: { fontSize: 13.5, fontFamily: Fonts.semiBold },
  drawerDivider: { height: 1, backgroundColor: "#EFEAF5" },
  radioOuter: {
    width: 19,
    height: 19,
    borderRadius: 10,
    borderWidth: 1.6,
    borderColor: "#B7AEBF",
    alignItems: "center",
    justifyContent: "center",
  },
  radioInner: { width: 10, height: 10, borderRadius: 5 },
  inlineCatInput: {
    flex: 1,
    fontSize: 14.5,
    fontFamily: Fonts.medium,
    paddingVertical: 2,
  },
  menuBackdrop: {
    flex: 1,
    backgroundColor: "rgba(20, 12, 30, 0.22)",
    alignItems: "flex-end",
    paddingTop: 52,
    paddingRight: 16,
  },
  menuCard: { borderRadius: 20, paddingVertical: 6, width: 205, elevation: 10 },
  menuItem: { paddingHorizontal: 16, paddingVertical: 11 },
  menuText: { fontSize: 14.5, fontFamily: Fonts.semiBold },
  menuDivider: { height: 1, marginVertical: 3, marginHorizontal: 12 },
  settingsRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  inlineDot: { width: 6, height: 6, borderRadius: 3 },
  sortRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  settingsContainer: { flex: 1, paddingHorizontal: 16, paddingTop: 8 },
  searchTopBar: {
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
  searchScreenTitle: { fontSize: 19, fontFamily: Fonts.extraBold },
  settingsCard: {
    borderRadius: 22,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  catListRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
  },
  catListLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  catListTitle: { fontSize: 15, fontFamily: Fonts.semiBold },
  catListRight: { flexDirection: "row", alignItems: "center", gap: 12 },
  catListCount: { fontSize: 14, fontFamily: Fonts.bold },
  addCatRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingTop: 8,
  },
  addCatInput: {
    flex: 1,
    fontSize: 14.5,
    fontFamily: Fonts.medium,
    paddingVertical: 4,
  },
  subAddMiniBtn: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 10,
  },
  subAddMiniText: { color: "#FFFFFF", fontSize: 12, fontFamily: Fonts.bold },
  binTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  emptyBinText: {
    color: "#D65A76",
    fontSize: 14,
    fontFamily: Fonts.bold,
    paddingRight: 6,
    marginBottom: 14,
  },
  binActionBtn: { padding: 8, marginLeft: 4 },
  nameModalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(25, 16, 36, 0.55)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  nameModalCard: {
    width: "100%",
    borderRadius: 24,
    padding: 22,
    alignItems: "center",
  },
  voicePulseCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  nameModalTitle: { fontSize: 20, fontFamily: Fonts.extraBold },
  nameModalSub: {
    fontSize: 13,
    fontFamily: Fonts.regular,
    textAlign: "center",
    marginTop: 6,
    marginBottom: 16,
  },
  nameTextInput: {
    width: "100%",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: Fonts.bold,
    textAlign: "center",
    marginBottom: 12,
  },
  nameSaveBtn: {
    width: "100%",
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: "center",
  },
  nameSaveBtnText: { color: "#FFFFFF", fontSize: 14.5, fontFamily: Fonts.bold },
});
