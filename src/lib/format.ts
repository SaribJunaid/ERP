/** Fixed demo "today" so all mock data stays consistent whenever the demo runs. */
export const TODAY = new Date("2026-12-14T11:30:00+05:00");
const START = Date.now();
/** Demo clock: starts at TODAY and advances in real time while the app is open. */
export const demoNow = () => new Date(TODAY.getTime() + (Date.now() - START));

export function pkr(n: number, opts: { compact?: boolean } = {}) {
  if (opts.compact) {
    const abs = Math.abs(n);
    if (abs >= 1_000_000) return `PKR ${(n / 1_000_000).toFixed(abs >= 10_000_000 ? 1 : 2)}M`;
    if (abs >= 1_000) return `PKR ${(n / 1_000).toFixed(0)}K`;
  }
  return `PKR ${Math.round(n).toLocaleString("en-PK")}`;
}

export const num = (n: number) => n.toLocaleString("en-PK");
export const usd = (n: number) => `USD ${n.toLocaleString("en-US")}`;

export function fmtDate(iso: string, withYear = true) {
  // Always render in Pakistan time so the demo looks identical in any viewer time zone.
  const parts = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Karachi" }).formatToParts(new Date(iso));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const s = `${get("day")} ${get("month")}`;
  return withYear ? `${s} ${get("year")}` : s;
}

export function fmtTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Karachi" });
}

export function fmtDateTime(iso: string) {
  return `${fmtDate(iso, false)}, ${fmtTime(iso)}`;
}

export function relative(iso: string, now: Date = demoNow()) {
  const diff = (now.getTime() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  const days = Math.floor(diff / 86400);
  if (days === 1) return "yesterday";
  if (days < 7) return `${days}d ago`;
  return fmtDate(iso, false);
}

export function addDays(iso: string, days: number) {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

export function daysBetween(a: string | Date, b: string | Date) {
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000);
}

export function cn(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function uid(prefix = "id") {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}
