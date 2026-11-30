import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  Bell,
  BellRing,
  CalendarDays,
  Check,
  ChevronLeft,
  CircleCheck,
  Clock3,
  Image as ImageIcon,
  MapPin,
  Minus,
  Pencil,
  Repeat,
  Share2,
  Star,
  Trash2,
  Volume2,
  X,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  Share,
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
import {
  formatMonthShort,
  formatShortDate,
  formatShortTime,
  formatSlashDate,
  SubItem,
  toIsoDate,
} from "@/types/reminder";

export default function ReminderDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const reminderId = Number(id);

  const {
    reminders,
    theme,
    isDark,
    customCategories,
    updateReminder,
    toggleReminderComplete,
    toggleSubItem,
    toggleStar,
    moveToRecycleBin,
  } = useBabyFlow();

  const reminder = reminders.find((r) => r.id === reminderId);

  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [subItems, setSubItems] = useState<SubItem[]>([]);
  const [dateObj, setDateObj] = useState<Date | null>(null);
  const [timeObj, setTimeObj] = useState<Date | null>(null);
  const [repeat, setRepeat] = useState("Don't repeat");
  const [earlyAlert, setEarlyAlert] = useState("No early alert");
  const [place, setPlace] = useState("");
  const [categoryName, setCategoryName] = useState("My reminders");
  const [photoUri, setPhotoUri] = useState<string | undefined>(undefined);
  const [important, setImportant] = useState(false);

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [fetchingGps, setFetchingGps] = useState(false);

  const safeBottomGap = Math.max(insets.bottom, 16) + 12;

  useEffect(() => {
    if (!reminder) return;
    setTitle(reminder.title);
    setSubItems(reminder.subItems ? [...reminder.subItems] : []);
    setImportant(reminder.important);
    setRepeat(reminder.repeat || "Don't repeat");
    setEarlyAlert(reminder.earlyAlert || "No early alert");
    setPlace(reminder.place || "");
    setCategoryName(reminder.categoryName || "My reminders");
    setPhotoUri(reminder.photoUri);

    const hasD =
      reminder.hasDate !== undefined
        ? reminder.hasDate
        : Boolean(reminder.date);
    const hasT =
      reminder.hasTime !== undefined
        ? reminder.hasTime
        : Boolean(reminder.time && reminder.time !== "No alert");

    if (hasD && reminder.isoDate) {
      const [y, m, d] = reminder.isoDate.split("-").map(Number);
      const parsedDate = new Date(y, m - 1, d);
      if (hasT) {
        const tsDate = new Date(reminder.timestamp);
        parsedDate.setHours(tsDate.getHours(), tsDate.getMinutes());
      }
      setDateObj(parsedDate);
    } else {
      setDateObj(null);
    }

    if (hasT) {
      setTimeObj(new Date(reminder.timestamp));
    } else {
      setTimeObj(null);
    }
  }, [reminder, isEditing]);

  if (!reminder) {
    return (
      <SafeAreaView
        style={[styles.safe, { backgroundColor: theme.background }]}
      >
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} style={styles.iconBtn}>
            <ChevronLeft size={26} color={theme.text} />
          </Pressable>
        </View>
        <View style={{ padding: 24, alignItems: "center" }}>
          <Text style={{ color: theme.text, fontFamily: Fonts.bold }}>
            Reminder not found
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const todayIso = toIsoDate(new Date());
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrowIso = toIsoDate(tomorrowDate);

  const displayDateText = () => {
    if (!reminder.date || reminder.noAlert) return "";
    if (reminder.isoDate === todayIso) return "Today";
    if (reminder.isoDate === tomorrowIso) return "Tomorrow";
    return reminder.date;
  };

  const handleShare = async () => {
    try {
      const checklistText = reminder.subItems?.length
        ? "\n" +
          reminder.subItems
            .map((s) => `${s.done ? "✓" : "○"} ${s.text}`)
            .join("\n")
        : "";
      const whenText = reminder.noAlert
        ? "No alert"
        : `${reminder.date} ${reminder.time}`.trim();
      await Share.share({
        message: `📌 ${reminder.title}${checklistText}\n🗓 ${whenText}`,
      });
    } catch {}
  };

  const handleDelete = () => {
    Alert.alert("Move to Recycle bin?", "You can restore it anytime later.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          moveToRecycleBin(reminder.id);
          router.back();
        },
      },
    ]);
  };

  const handleCompleteToggle = async () => {
    await toggleReminderComplete(reminder.id);
    router.back();
  };

  const onDateChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === "android") setShowDatePicker(false);
    if (event.type === "set" && selected) {
      setDateObj(selected);
    }
  };

  const onTimeChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === "android") setShowTimePicker(false);
    if (event.type === "set" && selected) {
      setTimeObj(selected);
    }
  };

  const handlePickGps = async () => {
    if (place) {
      setPlace("");
      return;
    }
    try {
      setFetchingGps(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission Needed", "Allow GPS access to set location.");
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const geo = await Location.reverseGeocodeAsync({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      });
      if (geo.length > 0) {
        const g = geo[0];
        setPlace(
          g.name || g.street || g.district || g.city || "Current Location",
        );
      }
    } catch {
      Alert.alert("GPS Error", "Could not fetch location.");
    } finally {
      setFetchingGps(false);
    }
  };

  const handlePickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.7,
    });
    if (!res.canceled && res.assets[0]?.uri) {
      setPhotoUri(res.assets[0].uri);
    }
  };

  const handleSaveEdits = async () => {
    const cleanSubs = subItems
      .map((s) => ({ ...s, text: s.text.trim() }))
      .filter((s) => s.text.length > 0);

    const finalTitle =
      title.trim() || (cleanSubs.length > 0 ? "My reminder" : "");
    if (!finalTitle) return;

    const hasDate = dateObj !== null;
    const hasTime = timeObj !== null;
    const isNoAlert = !hasDate && !hasTime;

    const baseDate = dateObj ? new Date(dateObj) : new Date();
    if (timeObj) {
      baseDate.setHours(timeObj.getHours(), timeObj.getMinutes(), 0, 0);
    } else {
      baseDate.setHours(9, 0, 0, 0);
    }

    await updateReminder(reminder.id, {
      title: finalTitle,
      subItems: cleanSubs.length > 0 ? cleanSubs : undefined,
      date: hasDate ? formatShortDate(baseDate) : "",
      isoDate: hasDate ? toIsoDate(baseDate) : "",
      monthKey: hasDate ? formatMonthShort(baseDate) : "",
      time: hasTime ? formatShortTime(timeObj) : "",
      hasDate,
      hasTime,
      noAlert: isNoAlert,
      timestamp: isNoAlert ? Number.MAX_SAFE_INTEGER : baseDate.getTime(),
      important,
      repeat: repeat !== "Don't repeat" ? repeat : undefined,
      earlyAlert: earlyAlert !== "No early alert" ? earlyAlert : undefined,
      place: place.trim() || undefined,
      photoUri,
      categoryName,
    });

    setIsEditing(false);
  };

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.background }]}
      edges={["top", "bottom"]}
    >
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />

      {/* TOP BAR: Back Chevron & Star */}
      <View style={styles.topBar}>
        <Pressable
          onPress={() => (isEditing ? setIsEditing(false) : router.back())}
          style={styles.iconBtn}
        >
          <ChevronLeft size={26} color={theme.text} />
        </Pressable>

        <Pressable
          onPress={() => {
            if (isEditing) setImportant((v) => !v);
            else toggleStar(reminder.id);
          }}
          style={styles.iconBtn}
        >
          <Star
            size={23}
            color={
              (isEditing ? important : reminder.important)
                ? "#EBC346"
                : theme.text
            }
            fill={
              (isEditing ? important : reminder.important) ? "#EBC346" : "none"
            }
          />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: safeBottomGap + 90,
        }}
      >
        {!isEditing ? (
          /* ============================================================
             VIEW MODE (Matches Screenshots 42408, 42410, 42412)
             ============================================================ */
          <>
            <View
              style={[
                styles.mainCard,
                {
                  backgroundColor: theme.backgroundElement,
                  borderColor: theme.border,
                },
              ]}
            >
              {/* Title + Sub-items Section */}
              <View style={styles.cardTopSection}>
                <Text
                  style={[
                    styles.viewTitle,
                    { color: theme.text },
                    reminder.completed && styles.strikeText,
                  ]}
                >
                  {reminder.title}
                </Text>

                {reminder.subItems && reminder.subItems.length > 0 && (
                  <View style={styles.viewSubList}>
                    {reminder.subItems.map((sub) => (
                      <Pressable
                        key={sub.id}
                        style={styles.viewSubRow}
                        onPress={() => toggleSubItem(reminder.id, sub.id)}
                      >
                        <View
                          style={[
                            styles.viewSubCircle,
                            sub.done && styles.viewSubCircleDone,
                          ]}
                        >
                          {sub.done && (
                            <Check size={11} color="#FFFFFF" strokeWidth={3} />
                          )}
                        </View>
                        <Text
                          style={[
                            styles.viewSubText,
                            { color: theme.text },
                            sub.done && styles.strikeText,
                          ]}
                        >
                          {sub.text}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                )}

                {reminder.photoUri ? (
                  <Image
                    source={{ uri: reminder.photoUri }}
                    style={styles.detailPhoto}
                  />
                ) : null}
              </View>

              {/* Date Row */}
              {displayDateText() ? (
                <>
                  <View
                    style={[styles.divider, { backgroundColor: theme.border }]}
                  />
                  <View style={styles.detailRow}>
                    <CalendarDays size={20} color={theme.text} />
                    <Text style={[styles.detailRowText, { color: theme.text }]}>
                      {displayDateText()}
                    </Text>
                  </View>
                </>
              ) : null}

              {/* Time Row */}
              {reminder.time && reminder.time !== "No alert" ? (
                <>
                  <View
                    style={[styles.divider, { backgroundColor: theme.border }]}
                  />
                  <View style={styles.detailRow}>
                    <Clock3 size={20} color={theme.text} />
                    <Text style={[styles.detailRowText, { color: theme.text }]}>
                      {reminder.time}
                    </Text>
                  </View>
                </>
              ) : null}

              {/* Place Row */}
              {reminder.place ? (
                <>
                  <View
                    style={[styles.divider, { backgroundColor: theme.border }]}
                  />
                  <View style={styles.detailRow}>
                    <MapPin size={20} color="#3AAFA9" />
                    <Text style={[styles.detailRowText, { color: theme.text }]}>
                      {reminder.place}
                    </Text>
                  </View>
                </>
              ) : null}

              {/* Alert Tone Row (Shown when alert is active) */}
              {!reminder.noAlert && (
                <>
                  <View
                    style={[styles.divider, { backgroundColor: theme.border }]}
                  />
                  <View style={styles.detailRow}>
                    <Volume2 size={20} color={theme.text} />
                    <Text style={[styles.detailRowText, { color: theme.text }]}>
                      Full screen: soft pastel chime
                    </Text>
                  </View>
                </>
              )}

              {/* Category Row */}
              <View
                style={[styles.divider, { backgroundColor: theme.border }]}
              />
              <View style={styles.detailRow}>
                <Bell size={20} color={theme.primary} fill={theme.primary} />
                <Text style={[styles.detailRowText, { color: theme.text }]}>
                  {reminder.categoryName || "My reminders"}
                </Text>
              </View>
            </View>

            {/* Right-Aligned Timestamp Footer */}
            <Text
              style={[styles.timestampFooter, { color: theme.textSecondary }]}
            >
              {reminder.updatedAt
                ? `Last modified: ${formatSlashDate(reminder.updatedAt)}`
                : `Created: ${formatSlashDate(reminder.createdAt)}`}
            </Text>
          </>
        ) : (
          /* ============================================================
             EDIT MODE (Matches Screenshot 42414)
             ============================================================ */
          <View
            style={[
              styles.mainCard,
              {
                backgroundColor: theme.backgroundElement,
                borderColor: theme.border,
              },
            ]}
          >
            {/* Title Input */}
            <View style={styles.editTopSection}>
              <TextInput
                style={[styles.editTitleInput, { color: theme.text }]}
                value={title}
                onChangeText={setTitle}
                placeholder="Reminder title"
                placeholderTextColor={theme.textSecondary}
                multiline
              />

              {/* Editable Checklist Sub-Items */}
              {subItems.map((sub) => (
                <View key={sub.id} style={styles.editSubRow}>
                  <View style={styles.editSubCircle} />
                  <TextInput
                    style={[styles.editSubInput, { color: theme.text }]}
                    value={sub.text}
                    placeholder="Item"
                    placeholderTextColor={theme.textSecondary}
                    onChangeText={(txt) =>
                      setSubItems((prev) =>
                        prev.map((s) =>
                          s.id === sub.id ? { ...s, text: txt } : s,
                        ),
                      )
                    }
                  />
                  <Pressable
                    hitSlop={8}
                    onPress={() =>
                      setSubItems((prev) => prev.filter((s) => s.id !== sub.id))
                    }
                  >
                    <X size={16} color={theme.textSecondary} />
                  </Pressable>
                </View>
              ))}

              {photoUri ? (
                <View style={styles.editPhotoWrap}>
                  <Image
                    source={{ uri: photoUri }}
                    style={styles.detailPhoto}
                  />
                  <Pressable
                    style={styles.removePhotoTag}
                    onPress={() => setPhotoUri(undefined)}
                  >
                    <X size={14} color="#FFFFFF" />
                  </Pressable>
                </View>
              ) : null}

              {/* Right-aligned Checklist + Photo Quick Icons */}
              <View style={styles.editInlineTools}>
                <Pressable
                  onPress={() =>
                    setSubItems((prev) => [
                      ...prev,
                      { id: `${Date.now()}`, text: "", done: false },
                    ])
                  }
                >
                  <CircleCheck size={22} color={theme.text} />
                </Pressable>
                <Pressable onPress={handlePickPhoto}>
                  <ImageIcon size={22} color={theme.text} />
                </Pressable>
              </View>
            </View>

            {/* Date Row with Minus (-) Clear Button */}
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <Pressable
              style={styles.detailRow}
              onPress={() => setShowDatePicker(true)}
            >
              <CalendarDays
                size={20}
                color={dateObj ? theme.text : theme.textSecondary}
              />
              <Text
                style={[
                  styles.detailRowText,
                  { color: dateObj ? theme.text : theme.textSecondary },
                ]}
              >
                {dateObj ? formatShortDate(dateObj) : "Date"}
              </Text>
              {dateObj && (
                <Pressable
                  hitSlop={10}
                  onPress={() => setDateObj(null)}
                  style={styles.minusBtn}
                >
                  <Minus size={14} color="#E05263" strokeWidth={2.8} />
                </Pressable>
              )}
            </Pressable>

            {/* Time Row with Minus (-) Clear Button */}
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <Pressable
              style={styles.detailRow}
              onPress={() => setShowTimePicker(true)}
            >
              <Clock3
                size={20}
                color={timeObj ? theme.text : theme.textSecondary}
              />
              <Text
                style={[
                  styles.detailRowText,
                  { color: timeObj ? theme.text : theme.textSecondary },
                ]}
              >
                {timeObj ? formatShortTime(timeObj) : "Time"}
              </Text>
              {timeObj && (
                <Pressable
                  hitSlop={10}
                  onPress={() => setTimeObj(null)}
                  style={styles.minusBtn}
                >
                  <Minus size={14} color="#E05263" strokeWidth={2.8} />
                </Pressable>
              )}
            </Pressable>

            {/* Early Alert Row */}
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <Pressable
              style={styles.detailRow}
              onPress={() => {
                const opts = [
                  "No early alert",
                  "5 mins before",
                  "15 mins before",
                  "1 hour before",
                ];
                setEarlyAlert(
                  opts[(opts.indexOf(earlyAlert) + 1) % opts.length],
                );
              }}
            >
              <BellRing size={20} color={theme.textSecondary} />
              <Text
                style={[styles.detailRowText, { color: theme.textSecondary }]}
              >
                {earlyAlert}
              </Text>
            </Pressable>

            {/* Repeat Row */}
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <Pressable
              style={styles.detailRow}
              onPress={() => {
                const opts = [
                  "Don't repeat",
                  "Every day",
                  "Every week",
                  "Every month",
                ];
                setRepeat(opts[(opts.indexOf(repeat) + 1) % opts.length]);
              }}
            >
              <Repeat size={20} color={theme.textSecondary} />
              <Text
                style={[styles.detailRowText, { color: theme.textSecondary }]}
              >
                {repeat}
              </Text>
            </Pressable>

            {/* Place Row (Mobile GPS) */}
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <Pressable style={styles.detailRow} onPress={handlePickGps}>
              {fetchingGps ? (
                <ActivityIndicator size="small" color={theme.primary} />
              ) : (
                <MapPin
                  size={20}
                  color={place ? "#3AAFA9" : theme.textSecondary}
                />
              )}
              <Text
                style={[
                  styles.detailRowText,
                  { color: place ? theme.text : theme.textSecondary },
                ]}
              >
                {place || "Place (Tap for GPS)"}
              </Text>
            </Pressable>

            {/* Alert Sound Row */}
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <View style={styles.detailRow}>
              <Volume2 size={20} color={theme.text} />
              <Text style={[styles.detailRowText, { color: theme.text }]}>
                Full screen: soft pastel chime
              </Text>
            </View>

            {/* Category Selector Row */}
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <Pressable
              style={styles.detailRow}
              onPress={() => {
                const nextIdx =
                  (customCategories.indexOf(categoryName) + 1) %
                  customCategories.length;
                setCategoryName(customCategories[nextIdx]);
              }}
            >
              <Bell size={20} color={theme.primary} fill={theme.primary} />
              <Text style={[styles.detailRowText, { color: theme.text }]}>
                {categoryName}
              </Text>
            </Pressable>
          </View>
        )}

        {showDatePicker && (
          <DateTimePicker
            value={dateObj || new Date()}
            mode="date"
            display={Platform.OS === "ios" ? "inline" : "default"}
            onChange={onDateChange}
          />
        )}

        {showTimePicker && (
          <DateTimePicker
            value={timeObj || new Date()}
            mode="time"
            display={Platform.OS === "ios" ? "spinner" : "default"}
            onChange={onTimeChange}
          />
        )}
      </ScrollView>

      {/* FLOATING BOTTOM PILL BAR */}
      {!isEditing ? (
        /* View Mode Bottom Pill: Complete | Edit | Share | Delete */
        <View
          style={[
            styles.bottomActionPill,
            {
              bottom: safeBottomGap,
              backgroundColor: theme.backgroundElement,
              borderColor: theme.border,
            },
          ]}
        >
          <Pressable style={styles.pillAction} onPress={handleCompleteToggle}>
            <Check size={20} color={theme.text} />
            <Text style={[styles.pillActionLabel, { color: theme.text }]}>
              {reminder.completed ? "Reopen" : "Complete"}
            </Text>
          </Pressable>

          <Pressable
            style={styles.pillAction}
            onPress={() => setIsEditing(true)}
          >
            <Pencil size={19} color={theme.text} />
            <Text style={[styles.pillActionLabel, { color: theme.text }]}>
              Edit
            </Text>
          </Pressable>

          <Pressable style={styles.pillAction} onPress={handleShare}>
            <Share2 size={19} color={theme.text} />
            <Text style={[styles.pillActionLabel, { color: theme.text }]}>
              Share
            </Text>
          </Pressable>

          <Pressable style={styles.pillAction} onPress={handleDelete}>
            <Trash2 size={19} color="#D65A76" />
            <Text style={[styles.pillActionLabel, { color: "#D65A76" }]}>
              Delete
            </Text>
          </Pressable>
        </View>
      ) : (
        /* Edit Mode Bottom Pill: Cancel | Save */
        <View
          style={[
            styles.bottomEditPill,
            {
              bottom: safeBottomGap,
              backgroundColor: theme.backgroundElement,
              borderColor: theme.border,
            },
          ]}
        >
          <Pressable
            style={styles.editPillHalf}
            onPress={() => setIsEditing(false)}
          >
            <Text style={[styles.editPillText, { color: theme.text }]}>
              Cancel
            </Text>
          </Pressable>

          <View
            style={[styles.editPillDivider, { backgroundColor: theme.border }]}
          />

          <Pressable style={styles.editPillHalf} onPress={handleSaveEdits}>
            <Text style={[styles.editPillText, { color: theme.primary }]}>
              Save
            </Text>
          </Pressable>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  iconBtn: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  mainCard: {
    borderRadius: 26,
    borderWidth: 1,
    overflow: "hidden",
    marginTop: 6,
  },
  cardTopSection: {
    padding: 20,
  },
  viewTitle: {
    fontSize: 20,
    fontFamily: Fonts.bold,
    lineHeight: 28,
  },
  strikeText: {
    textDecorationLine: "line-through",
    opacity: 0.55,
  },
  viewSubList: {
    marginTop: 16,
    gap: 14,
  },
  viewSubRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  viewSubCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.6,
    borderColor: "#B7AEBF",
    alignItems: "center",
    justifyContent: "center",
  },
  viewSubCircleDone: {
    backgroundColor: "#A59FAE",
    borderColor: "#A59FAE",
  },
  viewSubText: {
    fontSize: 16,
    fontFamily: Fonts.medium,
  },
  detailPhoto: {
    width: "100%",
    height: 150,
    borderRadius: 14,
    marginTop: 14,
  },
  divider: {
    height: 1,
    marginHorizontal: 18,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 17,
    gap: 15,
  },
  detailRowText: {
    flex: 1,
    fontSize: 15.5,
    fontFamily: Fonts.medium,
  },
  minusBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#FDECF0",
    alignItems: "center",
    justifyContent: "center",
  },
  timestampFooter: {
    textAlign: "right",
    fontSize: 12,
    fontFamily: Fonts.medium,
    marginTop: 10,
    marginRight: 8,
  },

  // Edit Mode
  editTopSection: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  editTitleInput: {
    fontSize: 20,
    fontFamily: Fonts.bold,
    paddingVertical: 4,
  },
  editSubRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 10,
  },
  editSubCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: "#B7AEBF",
  },
  editSubInput: {
    flex: 1,
    fontSize: 15.5,
    fontFamily: Fonts.medium,
    paddingVertical: 2,
  },
  editPhotoWrap: {
    position: "relative",
  },
  removePhotoTag: {
    position: "absolute",
    top: 20,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#30243B",
    alignItems: "center",
    justifyContent: "center",
  },
  editInlineTools: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 18,
    marginTop: 14,
  },

  // Bottom Pills
  bottomActionPill: {
    position: "absolute",
    alignSelf: "center",
    width: "84%",
    height: 62,
    borderRadius: 32,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingHorizontal: 10,
    elevation: 8,
  },
  pillAction: {
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  pillActionLabel: {
    fontSize: 11,
    fontFamily: Fonts.semiBold,
  },
  bottomEditPill: {
    position: "absolute",
    alignSelf: "center",
    width: "64%",
    height: 52,
    borderRadius: 28,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    elevation: 8,
  },
  editPillHalf: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
  },
  editPillDivider: {
    width: 1,
    height: 22,
  },
  editPillText: {
    fontSize: 15.5,
    fontFamily: Fonts.bold,
  },
});
