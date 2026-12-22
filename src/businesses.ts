/** A business is one object. Adding a profession means adding an object here, not writing code. */
export type Lang = "en" | "de" | "el";
export const LANGS: Lang[] = ["en", "de", "el"];
export type Voice = "nefeli" | "vassily";
export type Words = Record<Lang, string>;

/** Something a caller can ask for. The first word per language is spoken, the others are also understood. */
export type Item = { id: string; words: Record<Lang, string[]>; minutes: number; price?: number; weekday?: number; at?: string; places?: number };

export type Business = {
  id: string;
  name: Words;
  trade: Words;
  owner: Words;
  voice: Voice;
  zone: string;
  address: Words;
  /** Opening hours per weekday, 0 = Sunday. */
  hours: Partial<Record<number, [string, string][]>>;
  items: Item[];
} & (
  | { way: "appointments"; people: { id: string; with: Words }[] }
  | { way: "tables"; seats: number; stay: number; largest: number }
  | { way: "classes" }
  | { way: "callback" }
);

const same = (en: string, el: string): Words => ({ en, de: en, el });

const week = (days: number[], ...ranges: [string, string][]) => Object.fromEntries(days.map((d) => [d, ranges]));

export const BUSINESSES: Business[] = [
  {
    id: "nikos-barber", name: same("Nikos Barber Shop", "Κουρείο Νίκος"), owner: same("Nikos", "ο Νίκος"), voice: "nefeli", zone: "Europe/Athens", address: same("Ermou 10, Thessaloniki", "Ερμού 10, Θεσσαλονίκη"),
    trade: { en: "barber shop", de: "Barbershop", el: "κουρείο" },
    hours: { ...week([2, 3, 4, 5], ["09:00", "20:00"]), ...week([6], ["09:00", "16:00"]) },
    way: "appointments", people: [{ id: "Nikos", with: same("Nikos", "τον Νίκο") }, { id: "Aris", with: same("Aris", "τον Άρη") }],
    items: [
      { id: "cut", minutes: 30, price: 12, words: { en: ["haircut", "hair cut", "trim", "cut my hair"], de: ["Haarschnitt", "haare schneiden", "schneiden"], el: ["κούρεμα", "κουρευτώ", "μαλλιά"] } },
      { id: "cut-beard", minutes: 45, price: 18, words: { en: ["haircut and beard", "hair and beard", "cut and beard"], de: ["Haarschnitt mit Bart", "haare und bart", "haarschnitt und bart"], el: ["κούρεμα και γένια", "μαλλιά και γένια", "κούρεμα με γένια"] } },
      { id: "beard", minutes: 20, price: 8, words: { en: ["beard trim", "beard", "shave"], de: ["Bartpflege", "bart", "rasur"], el: ["γένια", "ξύρισμα", "μούσι"] } },
    ],
  },
  {
    id: "lemoni-taverna", name: same("Taverna Lemoni", "Ταβέρνα Λεμόνι"), owner: same("Eleni", "η Ελένη"), voice: "vassily", zone: "Europe/Athens", address: same("Plateia Aristotelous 4, Thessaloniki", "Πλατεία Αριστοτέλους 4, Θεσσαλονίκη"),
    trade: { en: "restaurant", de: "Restaurant", el: "ταβέρνα" },
    hours: week([0, 2, 3, 4, 5, 6], ["13:00", "23:30"]),
    way: "tables", seats: 40, stay: 120, largest: 10,
    items: [{ id: "table", minutes: 120, words: { en: ["table"], de: ["Tisch"], el: ["τραπέζι"] } }],
  },
  {
    id: "kyma-studio", name: same("Kyma Yoga Studio", "Κύμα Γιόγκα"), owner: same("Maria", "η Μαρία"), voice: "nefeli", zone: "Europe/Athens", address: same("Leoforos Nikis 25, Thessaloniki", "Λεωφόρος Νίκης 25, Θεσσαλονίκη"),
    trade: { en: "yoga studio", de: "Yogastudio", el: "στούντιο γιόγκα" },
    hours: week([1, 2, 3, 4, 5], ["08:00", "21:00"]),
    way: "classes",
    items: [
      { id: "yoga", minutes: 60, price: 10, weekday: 4, at: "19:00", places: 12, words: { en: ["yoga"], de: ["Yoga"], el: ["γιόγκα"] } },
      { id: "pilates", minutes: 50, price: 12, weekday: 1, at: "18:00", places: 8, words: { en: ["pilates"], de: ["Pilates"], el: ["πιλάτες"] } },
    ],
  },
  {
    id: "petros-plumbing", name: same("Petros Plumbing", "Υδραυλικά Πέτρος"), owner: same("Petros", "ο Πέτρος"), voice: "vassily", zone: "Europe/Athens", address: same("Thessaloniki", "Θεσσαλονίκη"),
    trade: { en: "plumber", de: "Klempner", el: "υδραυλικός" },
    hours: week([1, 2, 3, 4, 5, 6], ["08:00", "19:00"]),
    way: "callback", items: [],
  },
];

export const businessById = (id?: string | null) => BUSINESSES.find((b) => b.id === id);

/** NUMBERS="+15551234567=nikos-barber,+4930123=lemoni-taverna" */
export function businessForNumber(number: string, env: NodeJS.ProcessEnv = process.env): Business {
  const pair = (env.NUMBERS ?? "").split(",").map((p) => p.trim().split("=")).find(([n]) => n === number);
  return businessById(pair?.[1]) ?? businessById(env.DEFAULT_BUSINESS) ?? BUSINESSES[0];
}
