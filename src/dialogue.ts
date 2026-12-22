/** Decides what happens next. Plain code: the same words always lead to the same answer. */
import { businessById, type Business, type Lang } from "./businesses.js";
import { find, settle, type Offer } from "./calendar.js";
import { sayDay, sayTime, sayWhen, wall, weekdayOf } from "./clock.js";
import { SAY, type Lines } from "./lines.js";
import type { Store } from "./store.js";
import type { Stage, Talk } from "./talk-state.js";
import type { Meaning } from "./understand.js";

export type Reply = { say: string; texts: { to: string; body: string }[] };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export class Dialogue {
  private b: Business;
  private texts: Reply["texts"] = [];

  constructor(readonly t: Talk, private store: Store, private now: () => Date = () => new Date(), private texting = true) {
    this.b = businessById(t.business)!;
  }

  private get s(): Lines { return SAY[this.t.lang]; }
  get business() { return this.b; }
  get today() { return wall(this.now(), this.b.zone).date; }

  async hello(): Promise<string> {
    this.t.name = await this.store.nameOf(this.t.phone, this.b.id);
    this.t.question = this.s.help;
    return this.s.hello(this.b, this.t.voice);
  }

  switchTo(lang: Lang): string {
    this.t.lang = lang;
    if (this.t.stage === "open") this.t.question = this.s.help;
    else this.t.question = this.requestion();
    return `${this.s.switched} ${this.t.question}`;
  }

  async answer(said: string, m: Meaning): Promise<Reply> {
    this.texts = [];
    this.t.turns++;
    const say = await this.next(said, m);
    return { say, texts: this.texts };
  }

  // ------------------------------------------------------------------ one turn

  private async next(said: string, m: Meaning): Promise<string> {
    const { t, s, b } = this;
    if (m.speak) return this.switchTo(m.speak);
    if (m.greeting) return this.ask("open", s.help);

    if (t.stage === "note") { t.note = said; return this.askNote(); }
    if (t.stage === "area") { t.area = said; return this.askNote(); }
    if (t.stage === "note-name" && m.name) { t.name = m.name; return this.askNote(); }

    // A question can come at any moment. It is answered, and the conversation goes on where it was.
    if (m.intent === "price" || m.intent === "hours" || m.intent === "address") {
      this.learn(m, true);
      return `${this.fact(m.intent, m.item)} ${t.stage === "more" || t.stage === "open" ? this.ask(t.stage, s.more) : t.question}`;
    }
    if (m.intent === "person") return this.takeNote("message");
    if (m.intent === "cancel") return this.startDrop();

    if (t.stage === "drop") {
      if (m.yes === true) return this.drop();
      if (m.yes === false) return this.ask("more", s.kept);
    }
    if (t.stage === "waitlist") {
      if (m.yes === true) return this.wait();
      if (m.yes === false && !m.date && !m.time) return this.ask("more", s.more);
    }
    if ((t.stage === "more" || t.stage === "open") && !m.item && !m.date && !m.time && (m.intent === "bye" || (t.stage === "more" && m.yes === false))) return this.bye();
    if (m.intent === "bye" && !["confirm", "drop", "waitlist"].includes(t.stage)) return this.bye();
    if (t.stage === "more" && (m.item || m.intent === "book" || m.date)) this.fresh();

    if (b.way === "callback") {
      if (t.stage === "open" || t.stage === "more") {
        if (said.split(/\s+/).length > 3 && m.intent !== "book") { t.kind = "job"; t.note = said; return this.askNote(); }
        if (m.yes === true || m.intent === "book") return this.takeNote("job");
      }
      return this.missed();
    }

    if (t.stage === "choose") {
      const o = this.pick(m);
      if (o) { t.chosen = o; if (m.name) t.name = m.name; return this.settleName(); }
    }
    if (t.stage === "name" && m.name) { t.name = m.name; return this.settleName(); }
    if (t.stage === "confirm") {
      const other = m.date || m.time || m.item || m.person || m.party || m.part;
      if (!other && m.name && m.name !== t.name) { t.name = m.name; return this.settleName(); }
      if (m.yes === true && !other) return this.book();
      if (m.yes === false && !other) { t.chosen = undefined; t.want.time = undefined; return this.ask("open", s.change); }
    }

    if (!this.learn(m) && m.intent !== "book" && t.stage !== "open") return this.missed();
    if (!this.knowsSomething() && m.intent !== "book") return m.yes === true ? this.ask("open", s.help) : this.missed();
    t.misses = 0;
    return this.proceed();
  }

  /** Takes over new facts. Returns false if there were none. */
  private learn(m: Meaning, quietly = false): boolean {
    const w = this.t.want;
    let news = false;
    if (m.item && !(quietly && w.item)) { news = true; w.item = m.item; }
    if (quietly) return news;
    if (m.date) { news = true; w.date = m.date; if (!m.time) { w.time = undefined; } if (!m.part && !m.time) w.part = undefined; }
    if (m.time) { news = true; w.time = m.time; w.loose = m.loose; }
    if (m.part) { news = true; w.part = m.part; if (!m.time) w.time = undefined; }
    if (m.party) { news = true; w.party = m.party; }
    if (m.person) { news = true; w.person = m.person; }
    if (m.name) { news = true; this.t.name = m.name; }
    if (news) this.t.chosen = undefined;
    return news;
  }
  private knowsSomething() {
    const w = this.t.want;
    return Boolean(w.item || w.date || w.time || w.party || w.part);
  }
  private fresh() {
    Object.assign(this.t, { want: {}, offers: [], chosen: undefined, note: undefined, area: undefined, kind: undefined, stage: "open" });
  }

  private async proceed(): Promise<string> {
    const { t, s, b } = this;
    const w = t.want;
    if (b.way === "appointments" || b.way === "classes") {
      if (b.items.length === 1) w.item = b.items[0].id;
      if (!w.item) return this.ask("item", s.item(b.items.map((i) => i.words[t.lang][0])));
    }
    if (b.way === "tables") {
      if (!w.party) return this.ask("party", s.party);
      if (w.party > b.largest) { t.kind = "group"; t.note = `Table for ${w.party}, ${w.date ?? ""} ${w.time ?? ""}`.trim(); return `${s.tooMany(b.largest)} ${await this.askNote()}`; }
    }
    if (b.way !== "classes") {
      if (!w.date && !w.time) return this.ask("day", s.day);
      if (!w.date) w.date = this.today;
      if (b.way === "tables" && !w.time && !w.part) return this.ask("time", s.time);
    }
    const found = await find(b, w, this.store, this.now());
    if (!found.offers.length) return this.ask("waitlist", s.full);
    t.offers = found.offers;
    if (found.exact) { t.chosen = found.offers[0]; return this.settleName(); }
    const day = sayDay(found.offers[0].date, t.lang);
    const times = found.offers.map((o) => sayTime(o.time, t.lang));
    const line = found.asked && !w.time ? s.offer(day, times) : s.other(day, times);
    return this.ask("choose", cap(line), cap(s.offer(day, times)));
  }

  private pick(m: Meaning): Offer | undefined {
    const l = this.t.offers;
    if (m.date && !l.some((o) => o.date === m.date)) return undefined;
    if (m.time) return l.find((o) => o.time === (m.loose ? settle({ time: m.time, loose: true, part: m.part }, this.b.hours[weekdayOf(o.date)] ?? []) : m.time));
    if (m.pick !== undefined) return m.pick < 0 ? l.at(-1) : l[m.pick];
    if (m.yes === true && l.length === 1) return l[0];
    return undefined;
  }

  private settleName(): string {
    const { t, s, b } = this;
    if (!t.name) return this.ask("name", s.name);
    const o = t.chosen!;
    return this.ask("confirm", s.confirm(this.what(o.item, o.size), b.way === "appointments" ? b.people.find((p) => p.id === o.resource)!.with[t.lang] : null, sayWhen(new Date(o.start), b.zone, t.lang), t.name));
  }

  private async book(): Promise<string> {
    const { t, s, b } = this;
    const o = t.chosen!;
    const id = await this.store.book({ business: b.id, resource: o.resource, item: o.item, size: o.size, capacity: o.capacity, start: new Date(o.start), end: new Date(o.end), name: t.name!, phone: t.phone, lang: t.lang });
    if (id === null) { t.chosen = undefined; return `${s.taken} ${await this.proceed()}`; }
    const text = Boolean(t.phone && this.texting);
    if (text) this.texts.push({ to: t.phone, body: s.sms.booked(b.name[t.lang], this.what(o.item, o.size), sayWhen(new Date(o.start), b.zone, t.lang)) });
    this.fresh();
    return this.ask("more", text ? s.booked : s.bookedNoText, s.more);
  }

  // ------------------------------------------------------------------ cancel, waiting list, messages

  private async startDrop(): Promise<string> {
    const { t, s, b } = this;
    const [x] = await this.store.ofCaller(b.id, t.phone);
    if (!x) return this.ask("more", s.none, s.more);
    t.dropping = { id: x.id };
    return this.ask("drop", s.drop(this.what(x.item, x.size), sayWhen(x.start, b.zone, t.lang)));
  }
  private async drop(): Promise<string> {
    const { t, s, b } = this;
    const x = t.dropping && (await this.store.cancel(t.dropping.id, t.phone));
    t.dropping = undefined;
    if (!x) return this.ask("more", s.none, s.more);
    this.texts.push({ to: t.phone, body: s.sms.dropped(b.name[t.lang], sayWhen(x.start, b.zone, t.lang)) });
    const next = await this.store.nextWaiting(b.id, x.item, wall(x.start, b.zone).date);
    if (next) this.texts.push({ to: next.phone, body: SAY[next.lang].sms.free(b.name[next.lang], sayWhen(x.start, b.zone, next.lang)) });
    this.fresh();
    return this.ask("more", s.dropped, s.more);
  }
  private async wait(): Promise<string> {
    const { t, s, b } = this;
    if (!t.phone) return this.takeNote("message");
    await this.store.wait({ business: b.id, item: t.want.item ?? b.items[0].id, day: t.want.date ?? this.today, name: t.name, phone: t.phone, lang: t.lang });
    this.fresh();
    return this.ask("more", s.waiting, s.more);
  }
  private takeNote(kind: string): string {
    this.t.kind = kind;
    this.t.note = undefined;
    return this.ask("note", kind === "job" ? this.s.problem : this.s.note(this.b.owner[this.t.lang]));
  }
  private async askNote(): Promise<string> {
    const { t, s, b } = this;
    if (!t.note) return this.takeNote(t.kind ?? "message");
    if (t.kind === "job" && !t.area) return this.ask("area", s.area);
    if (!t.name) return this.ask("note-name", s.name);
    await this.store.note({ business: b.id, kind: t.kind ?? "message", body: t.note, area: t.area, name: t.name, phone: t.phone });
    this.fresh();
    return this.ask("more", cap(s.noted(b.owner[t.lang])), s.more);
  }

  // ------------------------------------------------------------------ small things

  private what(item: string, size: number) {
    if (this.b.way === "tables") return this.s.table(size);
    return cap(this.b.items.find((i) => i.id === item)?.words[this.t.lang][0] ?? item);
  }
  private fact(kind: "price" | "hours" | "address", item?: string): string {
    const { s, b, t } = this;
    if (kind === "address") return s.address(b.address[t.lang]);
    if (kind === "price") {
      const wanted = item ?? t.want.item;
      const l = b.items.filter((i) => i.price && (!wanted || i.id === wanted)).map((i) => ({ item: i.words[t.lang][0], price: i.price! }));
      return l.length ? cap(s.price(l)) : cap(s.noPrice(b.owner[t.lang]));
    }
    const day = (d: number) => new Intl.DateTimeFormat({ en: "en-US", de: "de-DE", el: "el-GR" }[t.lang], { weekday: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2026, 0, 4 + d)));
    const groups: { days: number[]; key: string }[] = [];
    for (const d of [1, 2, 3, 4, 5, 6, 0]) {
      const key = (b.hours[d] ?? []).map(([x, y]) => `${sayTime(x, t.lang)} ${s.until} ${sayTime(y, t.lang)}`).join(", ");
      const last = groups.at(-1);
      if (last && last.key === key) last.days.push(d);
      else groups.push({ days: [d], key });
    }
    return s.hours(groups.filter((g) => g.key).map((g) => ({ days: g.days.length > 1 ? `${day(g.days[0])} ${s.until} ${day(g.days.at(-1)!)}` : day(g.days[0]), time: g.key })));
  }
  private ask(stage: Stage, line: string, again?: string): string {
    this.t.stage = stage;
    this.t.question = again ?? line;
    return line;
  }
  /** The open question in the new language, after a switch. */
  private requestion(): string {
    const { t, s, b } = this;
    switch (t.stage) {
      case "item": return s.item(b.items.map((i) => i.words[t.lang][0]));
      case "day": return s.day;
      case "party": return s.party;
      case "time": return s.time;
      case "choose": return cap(s.offer(sayDay(t.offers[0].date, t.lang), t.offers.map((o) => sayTime(o.time, t.lang))));
      case "name": case "note-name": return s.name;
      case "confirm": return this.settleName();
      case "waitlist": return s.full;
      case "area": return s.area;
      case "note": return t.kind === "job" ? s.problem : s.note(b.owner[t.lang]);
      case "more": return s.more;
      default: return s.help;
    }
  }
  private missed(): string {
    const { t, s } = this;
    if (++t.misses >= 3) { t.misses = 0; return `${s.missed} ${this.takeNote("message")}`; }
    return `${s.missed} ${t.question}`;
  }
  private bye(): string {
    this.t.over = true;
    return this.s.bye;
  }
}
