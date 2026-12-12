// Display text for every enum value the API uses.
export const LABELS: Record<string, string> = {
  TODO: "To do",
  IN_PROGRESS: "In progress",
  DONE: "Done",
  ACTIVE: "Active",
  ON_HOLD: "On hold",
  COMPLETED: "Completed",
  HIGH: "High",
  MEDIUM: "Medium",
  LOW: "Low",
};

// day returns a date as YYYY-MM-DD in local time, the format of Task.dueDate.
export const day = (date = new Date()) => date.toLocaleDateString("en-CA");

export function addDays(value: string, days: number) {
  const date = new Date(`${value}T00:00`);
  date.setDate(date.getDate() + days);
  return day(date);
}

const format = (value: string, options: Intl.DateTimeFormatOptions) =>
  new Date(value.length === 10 ? `${value}T00:00` : value).toLocaleString(
    "en-GB",
    options,
  );

export const longDate = (value: string) =>
  format(value, { day: "numeric", month: "long", year: "numeric" });

export const shortDate = (value: string) =>
  format(value, { weekday: "short", day: "numeric", month: "short" });

export const dateTime = (value: string) =>
  format(value, {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

// dueText says how a due date relates to today, such as "due today".
export function dueText(dueDate: string) {
  const today = day();
  if (dueDate < today) return "overdue";
  if (dueDate === today) return "due today";
  if (dueDate === addDays(today, 1)) return "due tomorrow";
  return `due ${shortDate(dueDate)}`;
}

// ago turns an ISO timestamp into text such as "2 hours ago".
export function ago(iso: string) {
  const minutes = Math.round((Date.now() - Date.parse(iso)) / 60_000);
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (minutes < 60) return rtf.format(-minutes, "minute");
  if (minutes < 1440) return rtf.format(-Math.round(minutes / 60), "hour");
  return rtf.format(-Math.round(minutes / 1440), "day");
}
