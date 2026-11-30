import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { Alert, Platform, useColorScheme } from "react-native";

import { Colors } from "@/constants/theme";
import {
  formatMonthShort,
  formatShortDate,
  Reminder,
  STORAGE_KEY_CATEGORIES,
  STORAGE_KEY_REMINDERS,
  STORAGE_KEY_THEME,
  STORAGE_KEY_USERNAME,
  ThemePreference,
  toIsoDate,
} from "@/types/reminder";

let Notifications: any = null;
try {
  Notifications = require("expo-notifications");
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
} catch {
  Notifications = null;
}

type BabyFlowContextType = {
  reminders: Reminder[];
  activeReminders: Reminder[];
  recycledReminders: Reminder[];
  userName: string;
  setUserName: (name: string) => Promise<void>;
  welcomeModalOpen: boolean;
  setWelcomeModalOpen: (v: boolean) => void;
  customCategories: string[];
  addCustomCategory: (name: string) => void;
  deleteCustomCategory: (name: string) => void;
  themePref: ThemePreference;
  setThemePref: (mode: ThemePreference) => Promise<void>;
  resolvedMode: "light" | "dark";
  theme: typeof Colors.light | typeof Colors.dark;
  isDark: boolean;
  addReminder: (
    item: Omit<Reminder, "id" | "createdAt" | "notificationId">,
  ) => Promise<void>;
  updateReminder: (id: number, updates: Partial<Reminder>) => Promise<void>;
  toggleReminderComplete: (id: number) => Promise<void>;
  toggleSubItem: (reminderId: number, subId: string) => void;
  toggleStar: (id: number) => void;
  moveToRecycleBin: (id: number) => void;
  restoreFromBin: (id: number) => void;
  deleteForever: (id: number) => void;
  emptyRecycleBin: () => void;
  clearCompletedToBin: () => void;
  sendTestNotification: () => Promise<void>;
};

const BabyFlowContext = createContext<BabyFlowContextType | null>(null);

export function BabyFlowProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [themePref, setThemePrefState] = useState<ThemePreference>("system");
  const resolvedMode =
    themePref === "system"
      ? systemScheme === "dark"
        ? "dark"
        : "light"
      : themePref;
  const theme = Colors[resolvedMode];
  const isDark = resolvedMode === "dark";

  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [userName, setUserNameState] = useState("Baby");
  const [welcomeModalOpen, setWelcomeModalOpen] = useState(false);
  const [customCategories, setCustomCategories] = useState<string[]>([
    "My reminders",
  ]);

  useEffect(() => {
    const init = async () => {
      try {
        if (Notifications) {
          try {
            if (Platform.OS === "android") {
              await Notifications.setNotificationChannelAsync(
                "babyflow-alerts",
                {
                  name: "BabyFlow Reminders",
                  importance: Notifications.AndroidImportance?.MAX ?? 4,
                  vibrationPattern: [0, 250, 250, 250],
                  lightColor: "#A879D8",
                },
              );
            }
            await Notifications.requestPermissionsAsync();
          } catch {
            // Ignored inside Expo Go; works automatically in standalone APK
          }
        }

        const savedTheme = await AsyncStorage.getItem(STORAGE_KEY_THEME);
        if (
          savedTheme === "light" ||
          savedTheme === "dark" ||
          savedTheme === "system"
        ) {
          setThemePrefState(savedTheme);
        }

        const savedName = await AsyncStorage.getItem(STORAGE_KEY_USERNAME);
        if (savedName) {
          setUserNameState(savedName);
        } else {
          setWelcomeModalOpen(true);
        }

        const savedCats = await AsyncStorage.getItem(STORAGE_KEY_CATEGORIES);
        if (savedCats) {
          setCustomCategories(JSON.parse(savedCats));
        }

        const savedReminders = await AsyncStorage.getItem(
          STORAGE_KEY_REMINDERS,
        );
        if (savedReminders) {
          setReminders(JSON.parse(savedReminders));
        } else {
          const decDate = new Date(2026, 11, 17, 9, 0);
          setReminders([
            {
              id: 1,
              title: "Doomsday",
              date: formatShortDate(decDate),
              isoDate: toIsoDate(decDate),
              monthKey: formatMonthShort(decDate),
              time: "9:00 AM",
              hasDate: true,
              hasTime: true,
              timestamp: decDate.getTime(),
              important: false,
              completed: false,
              noAlert: false,
              categoryName: "My reminders",
              createdAt: Date.now(),
            },
          ]);
        }
      } catch (e) {
        console.log("BabyFlow init error:", e);
      }
    };
    init();
  }, []);

  const persistReminders = useCallback((next: Reminder[]) => {
    setReminders(next);
    AsyncStorage.setItem(STORAGE_KEY_REMINDERS, JSON.stringify(next)).catch(
      () => {},
    );
  }, []);

  const setUserName = async (name: string) => {
    const clean = name.trim() || "Baby";
    setUserNameState(clean);
    await AsyncStorage.setItem(STORAGE_KEY_USERNAME, clean);
  };

  const setThemePref = async (mode: ThemePreference) => {
    setThemePrefState(mode);
    await AsyncStorage.setItem(STORAGE_KEY_THEME, mode);
  };

  const addCustomCategory = (name: string) => {
    const clean = name.trim();
    if (!clean || customCategories.includes(clean)) return;
    const next = [...customCategories, clean];
    setCustomCategories(next);
    AsyncStorage.setItem(STORAGE_KEY_CATEGORIES, JSON.stringify(next)).catch(
      () => {},
    );
  };

  const deleteCustomCategory = (name: string) => {
    if (name === "My reminders") return;
    const next = customCategories.filter((c) => c !== name);
    setCustomCategories(next);
    AsyncStorage.setItem(STORAGE_KEY_CATEGORIES, JSON.stringify(next)).catch(
      () => {},
    );
  };

  const scheduleNotif = async (
    title: string,
    timestamp: number,
    noAlert?: boolean,
    repeat?: string,
  ): Promise<string | undefined> => {
    if (!Notifications || noAlert || timestamp <= Date.now() + 2000) {
      return undefined;
    }
    try {
      const triggerDate = new Date(timestamp);
      const trigger: any =
        repeat === "Every day"
          ? {
              type: Notifications.SchedulableTriggerInputTypes.DAILY,
              hour: triggerDate.getHours(),
              minute: triggerDate.getMinutes(),
            }
          : repeat === "Every week"
            ? {
                type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
                weekday: triggerDate.getDay() + 1,
                hour: triggerDate.getHours(),
                minute: triggerDate.getMinutes(),
              }
            : {
                type: Notifications.SchedulableTriggerInputTypes.DATE,
                date: triggerDate,
              };

      return await Notifications.scheduleNotificationAsync({
        content: {
          title: `Remind for u ${userName} 😁`,
          body: title,
          sound: true,
        },
        trigger,
      });
    } catch {
      return undefined;
    }
  };

  const cancelNotif = async (notifId?: string) => {
    if (!Notifications || !notifId) return;
    try {
      await Notifications.cancelScheduledNotificationAsync(notifId);
    } catch {}
  };

  const addReminder = async (
    item: Omit<Reminder, "id" | "createdAt" | "notificationId">,
  ) => {
    const notifId = await scheduleNotif(
      item.title,
      item.timestamp,
      item.noAlert,
      item.repeat,
    );
    const created: Reminder = {
      ...item,
      id: Date.now(),
      notificationId: notifId,
      createdAt: Date.now(),
    };
    persistReminders([created, ...reminders]);
  };

  const updateReminder = async (id: number, updates: Partial<Reminder>) => {
    const existing = reminders.find((r) => r.id === id);
    if (!existing) return;

    await cancelNotif(existing.notificationId);
    const merged: Reminder = {
      ...existing,
      ...updates,
      updatedAt: Date.now(),
    };

    const newNotifId = merged.completed
      ? undefined
      : await scheduleNotif(
          merged.title,
          merged.timestamp,
          merged.noAlert,
          merged.repeat,
        );

    merged.notificationId = newNotifId;
    persistReminders(reminders.map((r) => (r.id === id ? merged : r)));
  };

  const toggleReminderComplete = async (id: number) => {
    const target = reminders.find((r) => r.id === id);
    if (!target) return;
    const nextCompleted = !target.completed;
    if (nextCompleted) {
      await cancelNotif(target.notificationId);
    }
    persistReminders(
      reminders.map((r) =>
        r.id === id ? { ...r, completed: nextCompleted } : r,
      ),
    );
  };

  const toggleSubItem = (reminderId: number, subId: string) => {
    persistReminders(
      reminders.map((r) => {
        if (r.id !== reminderId || !r.subItems) return r;
        return {
          ...r,
          subItems: r.subItems.map((s) =>
            s.id === subId ? { ...s, done: !s.done } : s,
          ),
        };
      }),
    );
  };

  const toggleStar = (id: number) => {
    persistReminders(
      reminders.map((r) =>
        r.id === id ? { ...r, important: !r.important } : r,
      ),
    );
  };

  const moveToRecycleBin = (id: number) => {
    const target = reminders.find((r) => r.id === id);
    cancelNotif(target?.notificationId);
    persistReminders(
      reminders.map((r) => (r.id === id ? { ...r, deleted: true } : r)),
    );
  };

  const restoreFromBin = (id: number) => {
    persistReminders(
      reminders.map((r) => (r.id === id ? { ...r, deleted: false } : r)),
    );
  };

  const deleteForever = (id: number) => {
    persistReminders(reminders.filter((r) => r.id !== id));
  };

  const emptyRecycleBin = () => {
    persistReminders(reminders.filter((r) => !r.deleted));
  };

  const clearCompletedToBin = () => {
    persistReminders(
      reminders.map((r) => (r.completed ? { ...r, deleted: true } : r)),
    );
  };

  const sendTestNotification = async () => {
    if (!Notifications) {
      Alert.alert(
        "Notifications",
        "Local alerts require a development build or APK.",
      );
      return;
    }
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission Required",
        "Enable notifications in your phone settings for BabyFlow.",
      );
      return;
    }
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `Hey, ${userName}! 😁`,
        body: "Your BabyFlow mobile alerts are working perfectly! ✨",
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 2,
      },
    });
    Alert.alert("Alert Sent 🔔", "Check your notification bar in 2 seconds!");
  };

  const activeReminders = reminders.filter((r) => !r.deleted);
  const recycledReminders = reminders.filter((r) => r.deleted);

  return (
    <BabyFlowContext.Provider
      value={{
        reminders,
        activeReminders,
        recycledReminders,
        userName,
        setUserName,
        welcomeModalOpen,
        setWelcomeModalOpen,
        customCategories,
        addCustomCategory,
        deleteCustomCategory,
        themePref,
        setThemePref,
        resolvedMode,
        theme,
        isDark,
        addReminder,
        updateReminder,
        toggleReminderComplete,
        toggleSubItem,
        toggleStar,
        moveToRecycleBin,
        restoreFromBin,
        deleteForever,
        emptyRecycleBin,
        clearCompletedToBin,
        sendTestNotification,
      }}
    >
      {children}
    </BabyFlowContext.Provider>
  );
}

export function useBabyFlow() {
  const ctx = useContext(BabyFlowContext);
  if (!ctx) {
    throw new Error("useBabyFlow must be used inside BabyFlowProvider");
  }
  return ctx;
}
