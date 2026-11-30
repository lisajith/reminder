import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  MapPin,
  Plus,
  Sparkles,
  Star,
} from "lucide-react-native";
import { useMemo, useState } from "react";
import {
  Keyboard,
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
import { formatMonthShort, formatShortDate, toIsoDate } from "@/types/reminder";

export default function CalendarScreen() {
  const router = useRouter();
  const {
    activeReminders,
    userName,
    theme,
    isDark,
    addReminder,
    toggleReminderComplete,
  } = useBabyFlow();

  const [monthCursor, setMonthCursor] = useState<Date>(new Date());
  const [selectedIso, setSelectedIso] = useState<string>(toIsoDate(new Date()));
  const [quickTitle, setQuickTitle] = useState("");
  const [quickTime, setQuickTime] = useState("9:00 AM");

  const datesWithEvents = useMemo(() => {
    const map: Record<string, { pending: number; completed: number }> = {};
    activeReminders.forEach((r) => {
      if (!r.isoDate) return;
      if (!map[r.isoDate]) map[r.isoDate] = { pending: 0, completed: 0 };
      if (r.completed) map[r.isoDate].completed += 1;
      else map[r.isoDate].pending += 1;
    });
    return map;
  }, [activeReminders]);

  const calendarDays = useMemo(() => {
    const year = monthCursor.getFullYear();
    const month = monthCursor.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: (Date | null)[] = [];
    for (let i = 0; i < firstDayIndex; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(new Date(year, month, d));
    }
    return cells;
  }, [monthCursor]);

  const selectedDateReminders = useMemo(() => {
    return activeReminders.filter((r) => r.isoDate === selectedIso);
  }, [activeReminders, selectedIso]);

  const selectedDateLabel = useMemo(() => {
    const [y, m, d] = selectedIso.split("-").map(Number);
    const dateObj = new Date(y, m - 1, d);
    return dateObj.toLocaleDateString("en-US", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
  }, [selectedIso]);

  const handleAddForSelectedDate = async () => {
    if (!quickTitle.trim()) return;
    const [y, m, d] = selectedIso.split("-").map(Number);
    const targetDate = new Date(y, m - 1, d, 9, 0);

    await addReminder({
      title: quickTitle.trim(),
      date: formatShortDate(targetDate),
      isoDate: selectedIso,
      monthKey: formatMonthShort(targetDate),
      time: quickTime.trim() || "9:00 AM",
      hasDate: true,
      hasTime: true,
      timestamp: targetDate.getTime(),
      important: false,
      completed: false,
      deleted: false,
      noAlert: false,
      categoryName: "My reminders",
    });

    setQuickTitle("");
    Keyboard.dismiss();
  };

  const todayIso = toIsoDate(new Date());

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.background }]}
      edges={["top", "bottom"]}
    >
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      <View style={styles.container}>
        <View style={styles.header}>
          <View>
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
              {userName}’s{" "}
              <Text style={{ color: theme.primary }}>Schedule</Text>
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.topNavBar,
            { backgroundColor: theme.backgroundSelected },
          ]}
        >
          <Pressable style={styles.navPill} onPress={() => router.replace("/")}>
            <Text style={[styles.navPillText, { color: theme.textSecondary }]}>
              Home
            </Text>
          </Pressable>
          <Pressable
            style={[
              styles.navPill,
              styles.navPillActive,
              { backgroundColor: theme.backgroundElement },
            ]}
          >
            <Text style={[styles.navPillText, { color: theme.text }]}>
              Calendar
            </Text>
          </Pressable>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 40 }}
        >
          <View
            style={[
              styles.calendarCard,
              {
                backgroundColor: theme.backgroundElement,
                borderColor: theme.border,
              },
            ]}
          >
            <View style={styles.monthHeader}>
              <Pressable
                hitSlop={10}
                onPress={() =>
                  setMonthCursor(
                    new Date(
                      monthCursor.getFullYear(),
                      monthCursor.getMonth() - 1,
                      1,
                    ),
                  )
                }
              >
                <ChevronLeft size={21} color={theme.text} />
              </Pressable>

              <Text style={[styles.monthTitle, { color: theme.text }]}>
                {monthCursor.toLocaleDateString("en-US", {
                  month: "long",
                  year: "numeric",
                })}
              </Text>

              <Pressable
                hitSlop={10}
                onPress={() =>
                  setMonthCursor(
                    new Date(
                      monthCursor.getFullYear(),
                      monthCursor.getMonth() + 1,
                      1,
                    ),
                  )
                }
              >
                <ChevronRight size={21} color={theme.text} />
              </Pressable>
            </View>

            <View style={styles.weekRow}>
              {["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"].map(
                (day, idx) => (
                  <Text
                    key={day}
                    style={[
                      styles.weekLabel,
                      { color: theme.textSecondary },
                      idx === 0 && { color: "#E86F9A" },
                    ]}
                  >
                    {day}
                  </Text>
                ),
              )}
            </View>

            <View style={styles.daysGrid}>
              {calendarDays.map((dayObj, idx) => {
                if (!dayObj) {
                  return <View key={`empty-${idx}`} style={styles.dayCell} />;
                }

                const iso = toIsoDate(dayObj);
                const isSelected = iso === selectedIso;
                const isToday = iso === todayIso;
                const eventInfo = datesWithEvents[iso];

                return (
                  <Pressable
                    key={iso}
                    style={styles.dayCell}
                    onPress={() => setSelectedIso(iso)}
                  >
                    <View
                      style={[
                        styles.dayCircle,
                        isToday &&
                          !isSelected && {
                            borderWidth: 1.5,
                            borderColor: theme.primary,
                          },
                        isSelected && { backgroundColor: theme.primary },
                      ]}
                    >
                      <Text
                        style={[
                          styles.dayText,
                          { color: theme.text },
                          dayObj.getDay() === 0 && { color: "#E86F9A" },
                          isSelected && styles.dayTextSelected,
                        ]}
                      >
                        {dayObj.getDate()}
                      </Text>
                    </View>

                    {eventInfo &&
                    (eventInfo.pending > 0 || eventInfo.completed > 0) ? (
                      <View
                        style={[
                          styles.eventDot,
                          {
                            backgroundColor:
                              eventInfo.pending > 0
                                ? theme.primary
                                : theme.success,
                          },
                        ]}
                      />
                    ) : (
                      <View style={styles.eventDotPlaceholder} />
                    )}
                  </Pressable>
                );
              })}
            </View>
          </View>

          <Text style={[styles.selectedDateHeading, { color: theme.text }]}>
            {selectedDateLabel}
          </Text>

          <View
            style={[
              styles.quickAddBox,
              {
                backgroundColor: theme.backgroundElement,
                borderColor: theme.border,
              },
            ]}
          >
            <TextInput
              style={[styles.quickInput, { color: theme.text }]}
              placeholder="Add reminder on this date..."
              placeholderTextColor={theme.textSecondary}
              value={quickTitle}
              onChangeText={setQuickTitle}
              onSubmitEditing={handleAddForSelectedDate}
            />
            <Pressable
              style={[
                styles.timeBadgeBtn,
                { backgroundColor: theme.backgroundSelected },
              ]}
              onPress={() => {
                const slots = ["9:00 AM", "1:00 PM", "6:00 PM", "9:00 PM"];
                setQuickTime(
                  slots[(slots.indexOf(quickTime) + 1) % slots.length],
                );
              }}
            >
              <Clock3 size={12} color={theme.primary} />
              <Text style={[styles.timeBadgeText, { color: theme.primary }]}>
                {quickTime}
              </Text>
            </Pressable>
            <Pressable
              style={[styles.quickPlusBtn, { backgroundColor: theme.primary }]}
              onPress={handleAddForSelectedDate}
            >
              <Plus size={18} color="#FFFFFF" />
            </Pressable>
          </View>

          {selectedDateReminders.length === 0 ? (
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
                Free day ✨
              </Text>
              <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
                No reminders scheduled for this date yet.
              </Text>
            </View>
          ) : (
            selectedDateReminders.map((item) => (
              <Pressable
                key={item.id}
                onPress={() =>
                  router.push({
                    pathname: "/reminder-detail",
                    params: { id: String(item.id) },
                  })
                }
                style={[
                  styles.reminderCard,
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
                      styles.checkCircle,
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
                      styles.reminderTitle,
                      { color: theme.text },
                      item.completed && {
                        textDecorationLine: "line-through",
                        color: theme.textSecondary,
                      },
                    ]}
                  >
                    {item.title}
                  </Text>
                  <View style={styles.metaRow}>
                    <Text
                      style={[
                        styles.reminderMeta,
                        { color: theme.textSecondary },
                      ]}
                    >
                      {item.time || "All day"}
                    </Text>
                    {item.place ? (
                      <View style={styles.placePill}>
                        <MapPin size={10} color="#2C9691" />
                        <Text style={styles.placePillText}>{item.place}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>

                {item.important && (
                  <Star size={17} color="#EBC346" fill="#EBC346" />
                )}
              </Pressable>
            ))
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 15 },
  header: { paddingTop: 6, paddingBottom: 10 },
  vibeBadgeGradient: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 5,
    marginBottom: 5,
  },
  vibeBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontFamily: Fonts.extraBold,
    letterSpacing: 1.2,
  },
  heading: { fontSize: 25, fontFamily: Fonts.extraBold },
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
  navPillActive: { elevation: 1 },
  navPillText: { fontSize: 12, fontFamily: Fonts.bold },
  calendarCard: { borderRadius: 24, padding: 16, borderWidth: 1 },
  monthHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
    paddingHorizontal: 6,
  },
  monthTitle: { fontSize: 16, fontFamily: Fonts.extraBold },
  weekRow: { flexDirection: "row", marginBottom: 8 },
  weekLabel: {
    width: "14.28%",
    textAlign: "center",
    fontSize: 10.5,
    fontFamily: Fonts.bold,
  },
  daysGrid: { flexDirection: "row", flexWrap: "wrap" },
  dayCell: {
    width: "14.28%",
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  dayCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  dayText: { fontSize: 13.5, fontFamily: Fonts.semiBold },
  dayTextSelected: { color: "#FFFFFF", fontFamily: Fonts.extraBold },
  eventDot: { width: 5, height: 5, borderRadius: 3, marginTop: 2 },
  eventDotPlaceholder: { height: 5, marginTop: 2 },
  selectedDateHeading: {
    fontSize: 15.5,
    fontFamily: Fonts.extraBold,
    marginTop: 20,
    marginBottom: 10,
    marginLeft: 6,
  },
  quickAddBox: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginBottom: 12,
    borderWidth: 1,
    gap: 8,
  },
  quickInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: Fonts.medium,
    paddingVertical: 4,
  },
  timeBadgeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
  },
  timeBadgeText: { fontSize: 11, fontFamily: Fonts.bold },
  quickPlusBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyCard: {
    borderRadius: 20,
    padding: 22,
    alignItems: "center",
    borderWidth: 1,
  },
  emptyTitle: { fontSize: 14.5, fontFamily: Fonts.bold },
  emptySub: { fontSize: 12, fontFamily: Fonts.regular, marginTop: 3 },
  reminderCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    borderRadius: 20,
    padding: 14,
    marginBottom: 9,
    borderWidth: 1,
  },
  checkBtn: { paddingRight: 12, paddingTop: 1 },
  checkCircle: {
    width: 21,
    height: 21,
    borderRadius: 11,
    borderWidth: 1.8,
    borderColor: "#C5BCCE",
    alignItems: "center",
    justifyContent: "center",
  },
  reminderTitle: { fontSize: 15, fontFamily: Fonts.semiBold },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 5,
  },
  reminderMeta: { fontSize: 12, fontFamily: Fonts.medium },
  placePill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E7F8F7",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    gap: 3,
  },
  placePillText: { fontSize: 10.5, fontFamily: Fonts.bold, color: "#2C9691" },
});
