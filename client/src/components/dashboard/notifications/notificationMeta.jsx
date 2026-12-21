// Visual identity for every notification type, shared by the bell panel,
// the notifications page and toasts — one place to change the look.
import {
  LogIn, ShieldAlert, KeyRound, Lock, UserPlus, UserCog, UserMinus, UserCheck, UserX,
  Mail, Users, ClipboardList, ImageIcon, Settings, Newspaper, BookOpen, ShieldCheck, Layers,
} from "lucide-react";

export const CATEGORIES = {
  messages: { label: "Messages", hint: "Contacts, subscribers, M&E" },
  security: { label: "Security", hint: "Logins and passwords" },
  content: { label: "Content", hint: "News, publications, media" },
  team: { label: "Team", hint: "Staff accounts" },
  system: { label: "System", hint: "System events" },
};

const META = {
  CONTACT_RECEIVED: { icon: Mail, tone: "violet", category: "messages" },
  SUBSCRIBER_JOINED: { icon: Users, tone: "teal", category: "messages" },
  MANDE_SUBMITTED: { icon: ClipboardList, tone: "indigo", category: "messages" },
  LOGIN: { icon: LogIn, tone: "emerald", category: "security" },
  FAILED_LOGIN: { icon: ShieldAlert, tone: "red", category: "security" },
  SECURITY_ALERT: { icon: ShieldAlert, tone: "red", category: "security" },
  PASSWORD_CHANGED: { icon: KeyRound, tone: "amber", category: "security" },
  FIRST_LOGIN_PENDING: { icon: Lock, tone: "amber", category: "security" },
  USER_CREATED: { icon: UserPlus, tone: "sky", category: "team" },
  USER_UPDATED: { icon: UserCog, tone: "sky", category: "team" },
  USER_DELETED: { icon: UserMinus, tone: "red", category: "team" },
  USER_ACTIVATED: { icon: UserCheck, tone: "emerald", category: "team" },
  USER_DEACTIVATED: { icon: UserX, tone: "orange", category: "team" },
  POST_PUBLISHED: { icon: Newspaper, tone: "teal", category: "content" },
  PUBLICATION_ADDED: { icon: BookOpen, tone: "indigo", category: "content" },
  MEDIA_UPLOADED: { icon: ImageIcon, tone: "sky", category: "content" },
  BULK_ACTION: { icon: Layers, tone: "slate", category: "system" },
  SYSTEM: { icon: Settings, tone: "slate", category: "system" },
};

// Full class strings (not interpolated) so Tailwind keeps them in the build.
export const TONES = {
  violet: "bg-violet-50 text-violet-600 ring-violet-100",
  teal: "bg-teal-50 text-teal-600 ring-teal-100",
  indigo: "bg-indigo-50 text-indigo-600 ring-indigo-100",
  emerald: "bg-emerald-50 text-emerald-600 ring-emerald-100",
  red: "bg-red-50 text-red-600 ring-red-100",
  amber: "bg-amber-50 text-amber-600 ring-amber-100",
  sky: "bg-sky-50 text-sky-600 ring-sky-100",
  orange: "bg-orange-50 text-orange-600 ring-orange-100",
  slate: "bg-slate-100 text-slate-600 ring-slate-200",
};

export const metaFor = (type) => META[type] || { icon: ShieldCheck, tone: "slate", category: "system" };

export function NotificationIcon({ type, size = "md" }) {
  const { icon: Icon, tone } = metaFor(type);
  const box = size === "sm" ? "w-8 h-8 rounded-lg" : "w-10 h-10 rounded-xl";
  return (
    <span className={`${box} ${TONES[tone]} ring-1 flex items-center justify-center shrink-0`}>
      <Icon size={size === "sm" ? 15 : 18} strokeWidth={2} />
    </span>
  );
}

export function timeAgo(date) {
  const s = Math.floor((Date.now() - new Date(date)) / 1000);
  if (s < 45) return "just now";
  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return new Date(date).toLocaleDateString("en-NG", { day: "numeric", month: "short" });
}

/** "Today" / "Yesterday" / "Earlier this week" / "Older" grouping. */
export function dayGroup(date) {
  const d = new Date(date);
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const t = d.getTime();
  if (t >= start) return "Today";
  if (t >= start - 86400000) return "Yesterday";
  if (t >= start - 6 * 86400000) return "Earlier this week";
  return "Older";
}

export function groupByDay(items) {
  const groups = [];
  for (const item of items) {
    const label = dayGroup(item.createdAt);
    const last = groups[groups.length - 1];
    if (last?.label === label) last.items.push(item);
    else groups.push({ label, items: [item] });
  }
  return groups;
}

/** Notification types belonging to a category (for server-side filtering). */
export const typesFor = (category) =>
  Object.entries(META).filter(([, m]) => m.category === category).map(([type]) => type);
