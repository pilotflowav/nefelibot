/** Dates and times: local wall clock in, UTC out, and words for speech. */
import type { Lang } from "./businesses.js";

export type Wall = { date: string; time: string; weekday: number };

export function wall(at: Date, zone: string): Wall {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(at).map((x) => [x.type, x.value]));
  const date = `${p.year}-${p.month}-${p.day}`;
  return { date, time: `${p.hour}:${p.minute}`, weekday: weekdayOf(date) };
}

export function instant(date: string, time: string, zone: string): Date {
  const want = Date.parse(`${date}T${time}:00Z`);
  let t = want;
  for (let i = 0; i < 2; i++) {
    const w = wall(new Date(t), zone);
    t += want - Date.parse(`${w.date}T${w.time}:00Z`);
  }
  return new Date(t);
}

export const weekdayOf = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();
export const plusDays = (date: string, n: number) => new Date(Date.parse(`${date}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
export const toTime = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

const LOCALE: Record<Lang, string> = { en: "en-US", de: "de-DE", el: "el-GR" };
const HOUR_EL = ["δώδεκα", "μία", "δύο", "τρεις", "τέσσερις", "πέντε", "έξι", "επτά", "οκτώ", "εννέα", "δέκα", "έντεκα"];

export function sayTime(time: string, lang: Lang): string {
  const h = Number(time.slice(0, 2));
  const m = Number(time.slice(3, 5));
  if (lang === "en") return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "AM" : "PM"}`;
  if (lang === "de") return `${h} Uhr${m ? ` ${m}` : ""}`;
  const part = h < 12 ? "το πρωί" : h < 16 ? "το μεσημέρι" : h < 20 ? "το απόγευμα" : "το βράδυ";
  const next = HOUR_EL[(h + 1) % 12];
  const words = m === 0 ? HOUR_EL[h % 12] : m === 15 ? `${HOUR_EL[h % 12]} και τέταρτο` : m === 30 ? `${HOUR_EL[h % 12]} και μισή` : m === 45 ? `${next} παρά τέταρτο` : `${HOUR_EL[h % 12]} και ${m}`;
  return `${words} ${part}`;
}

export function sayDay(date: string, lang: Lang): string {
  const d = new Date(`${date}T12:00:00Z`);
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOCALE[lang], { ...o, timeZone: "UTC" }).format(d);
  if (lang === "de") return `${f({ weekday: "long" })}, den ${d.getUTCDate()}. ${f({ month: "long" })}`;
  if (lang === "el") return f({ weekday: "long", day: "numeric", month: "long" }).replace(",", "");
  return f({ weekday: "long", month: "long", day: "numeric" });
}

export function sayWhen(at: Date, zone: string, lang: Lang): string {
  const w = wall(at, zone);
  const t = sayTime(w.time, lang);
  if (lang === "en") return `${sayDay(w.date, lang)} at ${t}`;
  if (lang === "de") return `${sayDay(w.date, lang)} um ${t}`;
  const one = w.time.startsWith("13") || w.time.startsWith("01") || /^(12|00):45/.test(w.time);
  return `${sayDay(w.date, lang)} ${one ? "στη" : "στις"} ${t}`;
}
