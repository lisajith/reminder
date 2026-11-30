export type SubItem = {
  id: string;
  text: string;
  done: boolean;
};

export type Reminder = {
  id: number;
  title: string;
  date: string;
  isoDate: string;
  monthKey: string;
  time: string;
  hasDate?: boolean;
  hasTime?: boolean;
  timestamp: number;
  important: boolean;
  completed: boolean;
  deleted?: boolean;
  place?: string;
  noAlert?: boolean;
  repeat?: string;
  earlyAlert?: string;
  photoUri?: string;
  categoryName?: string;
  subItems?: SubItem[];
  notificationId?: string;
  createdAt: number;
  updatedAt?: number;
};

export type ThemePreference = "light" | "dark" | "system";
export type SortField = "alert" | "modified" | "title";
export type SortOrder = "asc" | "desc";

export const STORAGE_KEY_REMINDERS = "@babyflow_reminders_v6";
export const STORAGE_KEY_USERNAME = "@babyflow_username_v5";
export const STORAGE_KEY_CATEGORIES = "@babyflow_categories_v5";
export const STORAGE_KEY_THEME = "@babyflow_theme_v1";

export const toIsoDate = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export const formatShortDate = (d: Date) =>
  d.toLocaleDateString("en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

export const formatLongDate = (d: Date) =>
  d.toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
  });

export const formatMonthShort = (d: Date) =>
  d.toLocaleDateString("en-US", { month: "short" });

export const formatShortTime = (d: Date) =>
  d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

export const formatSlashDate = (ts?: number) => {
  const d = ts ? new Date(ts) : new Date();
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yy = String(d.getFullYear()).slice(-2);
  return `${dd}/${mm}/${yy}`;
};
