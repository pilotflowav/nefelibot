/** Everything specific to Twilio: signatures, TwiML, voices and SMS. */
import { createHmac, timingSafeEqual } from "node:crypto";
import { LANGS, type Lang, type Voice } from "./businesses.js";
import type { Store } from "./store.js";

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export const sign = (token: string, url: string, form: Record<string, string>) =>
  createHmac("sha1", token).update(url + Object.keys(form).sort().map((k) => k + form[k]).join("")).digest("base64");
export const signed = (token: string, url: string, form: Record<string, string>, header?: string) => Boolean(header) && same(sign(token, url, form), header!);

/** Proves that a WebSocket belongs to a call whose webhook was signed by Twilio. */
export const pass = (token: string, call: string, business: string) => createHmac("sha256", token).update(`nefelibot/${call}/${business}`).digest("hex");
export const passed = (token: string, call: string, business: string, given = "") => same(pass(token, call, business), given);

export const LOCALE: Record<Lang, string> = { en: "en-US", de: "de-DE", el: "el-GR" };

/** Twilio offers no male Greek voice of its own, so Vassily speaks Greek with an ElevenLabs voice through Twilio. */
const VOICES: Record<Voice, Record<Lang, [string, string]>> = {
  nefeli: { en: ["Google", "en-US-Chirp3-HD-Aoede"], de: ["Google", "de-DE-Chirp3-HD-Aoede"], el: ["Google", "el-GR-Wavenet-B"] },
  vassily: { en: ["Google", "en-US-Chirp3-HD-Charon"], de: ["Google", "de-DE-Chirp3-HD-Charon"], el: ["ElevenLabs", "3NIJOdpOh5ailCXf4Qmi-v4_turbo"] },
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const tag = (name: string, a: Record<string, string>) => `<${name} ${Object.entries(a).map(([k, v]) => `${k}="${esc(v)}"`).join(" ")}`;

export function connect(o: { socket: string; lang: Lang; voice: Voice; params: Record<string, string> }) {
  const languages = LANGS.map((l) => `${tag("Language", { code: LOCALE[l], ttsProvider: VOICES[o.voice][l][0], voice: VOICES[o.voice][l][1], transcriptionProvider: "Deepgram" })}/>`).join("");
  const params = Object.entries(o.params).map(([name, value]) => `${tag("Parameter", { name, value })}/>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?><Response><Connect>${tag("ConversationRelay", { url: o.socket, language: LOCALE[o.lang], interruptible: "speech", dtmfDetection: "true", applicationReconnect: "true" })}>${languages}${params}</ConversationRelay></Connect></Response>`;
}
export const sorry = () => `<?xml version="1.0" encoding="UTF-8"?><Response><Say>Sorry, we have a technical problem. Please call again later.</Say><Hangup/></Response>`;

export const canText = (env: NodeJS.ProcessEnv = process.env) => Boolean(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_FROM);

export async function sendText(store: Store, to: string, body: string, env: NodeJS.ProcessEnv = process.env) {
  const id = await store.text(to, body);
  if (!canText(env)) return;
  const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`, {
    method: "POST",
    headers: { Authorization: `Basic ${Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString("base64")}` },
    body: new URLSearchParams({ To: to, From: env.TWILIO_FROM!, Body: body }),
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  await store.textState(id, r?.ok ? "sent" : "failed");
}
