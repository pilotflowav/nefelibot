/** Finds free times. Works the same way for a chair, a dining room and a class. */
import type { Business } from "./businesses.js";
import { instant, plusDays, toMinutes, toTime, wall, weekdayOf } from "./clock.js";
import type { Store } from "./store.js";
import type { Part } from "./understand.js";

export type Want = { item?: string; date?: string; time?: string; loose?: boolean; part?: Part; party?: number; person?: string };
export type Offer = { start: string; end: string; date: string; time: string; resource: string; item: string; size: number; capacity: number };

const inPart = (time: string, part?: Part) => !part || (part === "morning" ? time < "12:00" : part === "afternoon" ? time >= "12:00" && time < "18:00" : time >= "17:00");

/** "at four" means the four o'clock that falls inside opening hours. */
export function settle(want: Want, ranges: [string, string][]): string | undefined {
  if (!want.time || !want.loose) return want.time;
  const m = toMinutes(want.time);
  const both = [m, (m + 720) % 1440].map(toTime);
  return both.find((t) => ranges.some(([a, b]) => t >= a && t < b) && inPart(t, want.part)) ?? both.find((t) => ranges.some(([a, b]) => t >= a && t < b)) ?? want.time;
}

function dayPlan(b: Business, want: Want, date: string): Omit<Offer, "start" | "end">[] & { minutes?: number } {
  const ranges = b.hours[weekdayOf(date)] ?? [];
  const base = { date, item: want.item ?? b.items[0]?.id ?? "", size: 1, capacity: 1 };
  if (b.way === "classes") {
    return b.items.filter((i) => (!want.item || i.id === want.item) && i.weekday === weekdayOf(date)).map((i) => ({ ...base, item: i.id, time: i.at!, resource: i.id, capacity: i.places! }));
  }
  if (b.way === "callback") return [];
  const minutes = b.way === "tables" ? 60 : (b.items.find((i) => i.id === want.item)?.minutes ?? 30);
  const out: Omit<Offer, "start" | "end">[] = [];
  for (const [open, close] of ranges)
    for (let m = toMinutes(open); m + minutes <= toMinutes(close); m += b.way === "tables" ? 30 : 15) {
      if (b.way === "tables") out.push({ ...base, time: toTime(m), resource: "room", size: want.party ?? 2, capacity: b.seats });
      else for (const p of b.people) if (!want.person || want.person === p.id) out.push({ ...base, time: toTime(m), resource: p.id });
    }
  return out;
}

export type Found = { offers: Offer[]; exact: boolean; asked: boolean };

/** `asked` is false when the wished day had nothing and a later day is offered instead. */
export async function find(b: Business, want: Want, store: Store, now = new Date(), howMany = 3): Promise<Found> {
  const today = wall(now, b.zone).date;
  const first = want.date && want.date > today ? want.date : today;
  for (let d = 0; d < 21; d++) {
    const date = plusDays(first, d);
    const taken = await store.between(b.id, instant(date, "00:00", b.zone), instant(plusDays(date, 1), "06:00", b.zone));
    const minutes = (o: { item: string }) => (b.way === "tables" ? b.stay : (b.items.find((i) => i.id === o.item)?.minutes ?? 30));
    const free: Offer[] = [];
    for (const o of dayPlan(b, want, date)) {
      const start = instant(date, o.time, b.zone);
      const end = new Date(start.getTime() + minutes(o) * 6e4);
      if (start.getTime() < now.getTime() + 30 * 6e4) continue;
      const used = taken.filter((t) => t.resource === o.resource && t.start < end && t.end > start).reduce((n, t) => n + t.size, 0);
      if (used + o.size <= o.capacity) free.push({ ...o, start: start.toISOString(), end: end.toISOString() });
    }
    if (!free.length) continue;
    const time = settle(want, b.hours[weekdayOf(date)] ?? []);
    if (time) {
      const hit = free.find((o) => o.time === time);
      if (hit && (d === 0 || !want.date)) return { offers: [hit], exact: true, asked: true };
      const near = [...free].sort((x, y) => Math.abs(toMinutes(x.time) - toMinutes(time)) - Math.abs(toMinutes(y.time) - toMinutes(time)));
      return { offers: apart(near, 2, 15).sort((x, y) => x.time.localeCompare(y.time)), exact: false, asked: d === 0 };
    }
    const fit = free.filter((o) => inPart(o.time, want.part));
    if (!fit.length) {
      if (d === 0 && want.date) return { offers: spread(free, howMany), exact: false, asked: false };
      continue;
    }
    return { offers: spread(fit, howMany), exact: false, asked: d === 0 || !want.date };
  }
  return { offers: [], exact: false, asked: false };
}

/** Up to n times spread over the whole period, instead of the first ones in a row. */
function spread(list: Offer[], n: number): Offer[] {
  const l = apart(list, 99, 60);
  return l.length <= n ? l : Array.from({ length: n }, (_, i) => l[Math.round((i * (l.length - 1)) / (n - 1))]);
}

/** A few times with some distance between them are easier to follow on the phone. */
function apart(list: Offer[], n: number, gap: number): Offer[] {
  const out: Offer[] = [];
  for (const o of list) if (out.length < n && out.every((x) => Math.abs(toMinutes(x.time) - toMinutes(o.time)) >= gap)) out.push(o);
  return out;
}
