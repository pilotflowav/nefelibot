import type { Lang, Voice } from "./businesses.js";
import type { Offer, Want } from "./calendar.js";

export type Stage = "open" | "item" | "day" | "party" | "time" | "choose" | "name" | "confirm" | "more" | "drop" | "waitlist" | "note" | "area" | "note-name";

/** The whole conversation in one small object, saved after every turn. */
export type Talk = {
  business: string; lang: Lang; voice: Voice; phone: string; stage: Stage; want: Want; name?: string;
  offers: Offer[]; chosen?: Offer; dropping?: { id: number }; note?: string; area?: string; kind?: string;
  question: string; misses: number; over: boolean; started: number; turns: number;
};

export const newTalk = (business: string, lang: Lang, voice: Voice, phone: string, now = Date.now()): Talk => ({
  business, lang, voice, phone, stage: "open", want: {}, offers: [], question: "", misses: 0, over: false, started: now, turns: 0,
});
