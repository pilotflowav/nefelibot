/** The web pages: demo home, sign-in and the app with calendar, messages, customers and business. */
import { BUSINESSES, type Business, type Lang } from "./businesses.js";
import { instant, plusDays, toMinutes, toTime, wall, weekdayOf } from "./clock.js";
import { installButton } from "./install.js";
import { esc, frame, langSwitch } from "./look.js";
import type { Store } from "./store.js";
import { WORDS } from "./words.js";

export type Visit = { b: Business; store: Store; lang: Lang; url: URL; owner: boolean; msg?: string };
export const VIEWS = ["calendar", "messages", "customers", "business"] as const;
export type View = (typeof VIEWS)[number];

const LOCALE: Record<Lang, string> = { en: "en-GB", de: "de-DE", el: "el-GR" };
const day = (date: string, lang: Lang, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOCALE[lang], { ...o, timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const LATIN: Record<string, string> = Object.fromEntries("αa βv γg δd εe ζz ηi θth ιi κk λl μm νn ξx οo πp ρr σs ςs τt υy φf χch ψps ωo".split(" ").map((x) => [x[0], x.slice(1)]));
/** Visitors of the demo see only an initial and two digits. */
const nameFor = (v: Visit, n: string) => { if (v.owner) return n; const c = n.trim().normalize("NFD")[0]?.toLowerCase() ?? ""; return `${(LATIN[c] ?? c).toUpperCase()}•••`; };
const phoneFor = (v: Visit, p: string) => (v.owner ? p : p ? `••• ${p.slice(-2)}` : "");
const itemName = (b: Business, id: string, size: number, lang: Lang) => (b.way === "tables" ? WORDS[lang].table(size) : cap(b.items.find((i) => i.id === id)?.words[lang][0] ?? id));
const link = (v: Visit, over: Record<string, string | null>, path = "/app") => {
  const p = new URLSearchParams({ b: v.b.id });
  for (const [k, x] of Object.entries(over)) if (x === null) p.delete(k); else p.set(k, x);
  return esc(`${path}?${p}`);
};
const businessPick = (v: Visit, view: string) => `<form class="pick" action="/app"><input type="hidden" name="view" value="${view}"><select name="b" aria-label="${esc(WORDS[v.lang].business)}" onchange="this.form.submit()">${BUSINESSES.map((x) => `<option value="${x.id}"${x === v.b ? " selected" : ""}>${esc(x.name[v.lang])}</option>`).join("")}</select></form>`;

/* ---------- calendar ---------- */

type Event = { id: number; from: number; to: number; title: string; who: string; more: string; cls: string; col: string; when: string };

/** Puts overlapping bookings next to each other. */
function lanes(list: Event[]) {
  const out: (Event & { lane: number; of: number })[] = [];
  let group: (Event & { lane: number; of: number })[] = [];
  let end = -1;
  const flush = () => { const of = Math.max(0, ...group.map((g) => g.lane + 1)); group.forEach((g) => (g.of = of)); out.push(...group); group = []; };
  for (const e of [...list].sort((a, b) => a.from - b.from || a.id - b.id)) {
    if (e.from >= end) { flush(); end = -1; }
    let lane = 0;
    while (group.some((g) => g.lane === lane && g.to > e.from)) lane++;
    group.push({ ...e, lane, of: 1 });
    end = Math.max(end, e.to);
  }
  flush();
  return out;
}

export async function calendar(v: Visit) {
  const { b, lang, store } = v;
  const t = WORDS[lang];
  if (b.way === "callback") return `<div class="card empty"><h2>${t.noCalendar}</h2><p><a href="${link(v, { view: "messages" })}">${t.noCalendarHint}</a></p></div>`;
  const now = wall(new Date(), b.zone);
  const asked = v.url.searchParams.get("date") ?? "";
  // Without a date, the demo follows the newest booking.
  const newest = v.owner || asked ? null : await store.newest(b.id);
  const date = /^20\d\d-\d\d-\d\d$/.test(asked) && !Number.isNaN(Date.parse(asked)) ? asked : newest ? wall(newest, b.zone).date : now.date;
  const week = v.url.searchParams.get("span") === "week";
  const first = week ? plusDays(date, -((weekdayOf(date) + 6) % 7)) : date;
  const dates = Array.from({ length: week ? 7 : 1 }, (_, i) => plusDays(first, i));
  const rows = await store.agenda(b.id, instant(first, "00:00", b.zone), instant(plusDays(first, dates.length), "00:00", b.zone));
  const people = b.way === "appointments" && !week ? b.people.map((p) => p.id) : null;

  const events: Event[] = rows.map((r) => {
    const s = wall(r.start, b.zone), e = wall(r.end, b.zone);
    const more = r.gone ? t.cancelled : r.fresh && r.phone ? t.byPhone[r.lang] : phoneFor(v, r.phone);
    return { id: r.id, from: toMinutes(s.time), to: e.date > s.date ? 1440 : toMinutes(e.time), title: itemName(b, r.item, r.size, lang), who: nameFor(v, r.name), more, cls: r.gone ? "gone" : r.fresh ? "fresh" : "", col: people ? r.resource : s.date, when: `${day(s.date, lang, { weekday: "short", day: "numeric", month: "short" })}, ${s.time}–${e.time}` };
  });
  const open = dates.flatMap((d) => b.hours[weekdayOf(d)] ?? []);
  const starts = [...open.map(([a]) => toMinutes(a)), ...events.map((e) => e.from)];
  const ends = [...open.map(([, z]) => toMinutes(z)), ...events.map((e) => e.to)];
  const from = Math.floor((starts.length ? Math.min(...starts) : 540) / 60) * 60;
  const to = Math.ceil((ends.length ? Math.max(...ends) : 1020) / 60) * 60;
  const h = week ? 46 : 58;
  const y = (m: number) => ((m - from) / 60) * h;

  const cols = (people ?? dates).map((c) => {
    const d = people ? date : c;
    const ranges = b.hours[weekdayOf(d)] ?? [];
    const bg = ranges.length ? ranges.map(([a, z]) => `<i class="open" style="top:${y(toMinutes(a))}px;height:${y(toMinutes(z)) - y(toMinutes(a))}px"></i>`).join("") : `<div class="open shut">${t.closed}</div>`;
    const blocks = lanes(events.filter((e) => e.col === c)).map((e) => {
      const style = `top:${(y(e.from) + 2).toFixed(0)}px;height:${Math.max(week ? 34 : 44, y(e.to) - y(e.from) - 4).toFixed(0)}px;${week ? `left:${4 + e.lane * 17}px;right:4px;width:auto;z-index:${e.lane}` : `left:calc(${(e.lane / e.of) * 100}% + 4px);width:calc(${100 / e.of}% - 8px)`}`;
      const inner = week ? `<b>${toTime(e.from)}</b>${esc(e.who)}<em>${esc(e.title)}</em>` : `<b>${toTime(e.from)} ${esc(e.title)} · ${esc(e.who)}</b>${e.more ? `<em>${esc(e.more)}</em>` : ""}`;
      return v.owner && e.cls !== "gone" ? `<button type="button" class="ev ${e.cls}" style="${style}" data-id="${e.id}" data-title="${esc(e.title)}" data-who="${esc(e.who)}" data-when="${esc(e.when)}">${inner}</button>` : `<div class="ev ${e.cls}" style="${style}">${inner}</div>`;
    }).join("");
    const line = d === now.date && toMinutes(now.time) > from && toMinutes(now.time) < to ? `<i class="line" style="top:${y(toMinutes(now.time)).toFixed(0)}px"></i>` : "";
    return `<div class="col" style="height:${y(to)}px">${bg}${blocks}${line}</div>`;
  }).join("");
  const heads = (people ?? dates).map((c) => `<b${!people && c === now.date ? ' class="now"' : ""}>${people ? esc(c) : esc(day(c, lang, week ? { weekday: "short", day: "numeric" } : { weekday: "long" }))}</b>`).join("");
  const span = week ? "week" : "day";
  const title = week ? `${day(first, lang, { day: "numeric", month: "short" })} – ${day(plusDays(first, 6), lang, { day: "numeric", month: "short", year: "numeric" })}` : day(date, lang, { weekday: "long", day: "numeric", month: "long" });
  const step = week ? 7 : 1;
  return `<section class="card"><div class="tools"><div class="seg"><a href="${link(v, { date })}"${week ? "" : ' class="on"'}>${t.day}</a><a href="${link(v, { date, span: "week" })}"${week ? ' class="on"' : ""}>${t.week}</a></div>
<a class="btn quiet small arrow" href="${link(v, { date: plusDays(date, -step), span })}" aria-label="${t.back}">‹</a><a class="btn quiet small" href="${link(v, { date: now.date, span })}">${t.today}</a><a class="btn quiet small arrow" href="${link(v, { date: plusDays(date, step), span })}" aria-label="${t.on}">›</a>
<h1>${esc(cap(title))}</h1>${v.owner ? `<button type="button" class="btn pink small" data-open="book" data-date="${date}">+ ${t.newBooking}</button>` : ""}</div>
<div class="grid" style="--n:${(people ?? dates).length};--h:${h}px;--min:${week ? 118 : 0}px"><div class="heads"><span></span>${heads}</div><div class="cols"><div class="hours">${Array.from({ length: (to - from) / 60 - 1 }, (_, i) => `<span style="top:${(i + 1) * h}px">${toTime(from + (i + 1) * 60)}</span>`).join("")}</div>${cols}</div></div></section>`;
}

/* ---------- the other views ---------- */

async function messages(v: Visit) {
  const t = WORDS[v.lang];
  const list = await v.store.notes(v.b.id);
  if (!list.length) return `<div class="card empty"><h2>${t.noMessages}</h2><p class="soft">${t.noMessagesHint}</p></div>`;
  return `<section class="card"><ul class="msgs">${list.map((n) => {
    const w = wall(new Date(n.made), v.b.zone);
    const who = [n.name ? nameFor(v, n.name) : "", phoneFor(v, n.phone), v.owner && n.area ? `${t.area}: ${n.area}` : ""].filter(Boolean).join(" · ");
    return `<li class="${n.done ? "done" : ""}"><span class="pill${n.kind === "job" ? " job" : ""}">${n.kind === "job" ? t.jobKind : t.noteKind}</span><div><p>${v.owner ? `<b>${esc(n.body)}</b>` : `<b>${t.hidden}</b>`}</p><p class="soft">${esc(who)}${who ? " · " : ""}${esc(day(w.date, v.lang, { day: "numeric", month: "short" }))}, ${w.time}</p></div>${v.owner && !n.done ? `<form method="post" action="/app/do"><input type="hidden" name="act" value="done"><input type="hidden" name="b" value="${v.b.id}"><input type="hidden" name="id" value="${n.id}"><button class="btn quiet small">${t.done}</button></form>` : "<span></span>"}</li>`;
  }).join("")}</ul></section>`;
}

async function customers(v: Visit) {
  const t = WORDS[v.lang];
  const list = await v.store.customers(v.b.id);
  if (!list.length) return `<div class="card empty"><h2>${t.noCustomers}</h2><p class="soft">${t.noCustomersHint}</p></div>`;
  const when = (d: Date) => { const w = wall(new Date(d), v.b.zone); return `${day(w.date, v.lang, { weekday: "short", day: "numeric", month: "short" })}, ${w.time}`; };
  return `<section class="card wide"><table style="margin-top:8px"><thead><tr><th>${t.name}</th><th>${t.phone}</th><th>${t.visits}</th><th>${t.next}</th></tr></thead><tbody>${list.map((c) => `<tr><td><b>${esc(nameFor(v, c.name))}</b></td><td>${esc(phoneFor(v, c.phone))}</td><td>${c.visits}</td><td>${c.next ? esc(when(c.next)) : `<span class="soft">${t.none}</span>`}</td></tr>`).join("")}</tbody></table></section>`;
}

function business(v: Visit) {
  const { b, lang } = v;
  const t = WORDS[lang];
  const hours = [1, 2, 3, 4, 5, 6, 0].map((d) => `<dt>${esc(cap(day(plusDays("2027-01-03", d), lang, { weekday: "long" })))}</dt><dd>${(b.hours[d] ?? []).map(([a, z]) => `${a}–${z}`).join(", ") || `<span class="soft">${t.closed}</span>`}</dd>`).join("");
  const items = b.items.map((i) => `<dt>${esc(cap(i.words[lang][0]))}</dt><dd>${[b.way === "tables" ? "" : `${i.minutes} ${t.minutes}`, i.price ? `€${i.price}` : "", i.at ? `${esc(day(plusDays("2027-01-03", i.weekday!), lang, { weekday: "short" }))} ${i.at}` : "", i.places ? `${i.places} ${t.places}` : ""].filter(Boolean).join(" · ")}</dd>`).join("");
  return `<div class="two"><section class="card"><h2>${esc(b.name[lang])}</h2><dl><dt>${t.way}</dt><dd>${t.ways[b.way]}</dd><dt>${t.voice}</dt><dd>${cap(b.voice)}</dd><dt>${t.address}</dt><dd>${esc(b.address[lang])}</dd>${b.way === "tables" ? `<dt>${t.seats}</dt><dd>${b.seats}</dd>` : ""}${b.way === "appointments" ? `<dt>${t.who}</dt><dd>${b.people.map((p) => esc(p.id)).join(", ")}</dd>` : ""}</dl>${items ? `<h2 style="margin-top:24px">${t.services}</h2><dl>${items}</dl>` : ""}</section><section class="card"><h2>${t.hours}</h2><dl>${hours}</dl></section></div><p class="soft">${t.fromCode}</p>`;
}

/* ---------- frames ---------- */

export async function part(v: Visit, view: View) {
  const inner = view === "messages" ? await messages(v) : view === "customers" ? await customers(v) : view === "business" ? business(v) : await calendar(v);
  const { calls, notes } = await v.store.counts(v.b.id);
  return `${inner}<template data-calls="${calls}" data-notes="${notes}"></template>`;
}

function dialogs(v: Visit) {
  const { b, lang } = v;
  const t = WORDS[lang];
  if (!v.owner || b.way === "callback") return "";
  const hide = (act: string) => `<input type="hidden" name="act" value="${act}"><input type="hidden" name="b" value="${b.id}">`;
  const what = b.way === "tables" ? `<label>${t.party}<input name="size" type="number" min="1" max="${b.largest}" value="2" required></label>` : `<label>${t.what}<select name="item">${b.items.map((i) => `<option value="${i.id}">${esc(cap(i.words[lang][0]))}</option>`).join("")}</select></label>`;
  const who = b.way === "appointments" ? `<label>${t.who}<select name="person">${b.people.map((p) => `<option>${esc(p.id)}</option>`).join("")}</select></label>` : "";
  return `<dialog id="book"><h1>${t.newBooking}</h1><form method="post" action="/app/do">${hide("book")}<div class="pair">${what}${who}</div><div class="pair"><label>${t.date}<input name="date" type="date" required></label>${b.way === "classes" ? "" : `<label>${t.time}<input name="time" type="time" step="900" required></label>`}</div><label>${t.name}<input name="name" maxlength="60" required></label><label>${t.phone}<input name="phone" type="tel" placeholder="+30…" pattern="\\+?[0-9 ]{8,18}"></label><div class="foot"><button type="button" class="btn quiet" data-close>${t.closeIt}</button><button class="btn pink">${t.save}</button></div></form></dialog>
<dialog id="one"><h1 data-t></h1><p class="soft" data-w style="margin-top:6px"></p><form method="post" action="/app/do" onsubmit="return confirm('${esc(t.sure)}')">${hide("drop")}<input type="hidden" name="id"><div class="foot"><button type="button" class="btn quiet" data-close>${t.closeIt}</button><button class="btn">${t.cancel}</button></div></form></dialog>`;
}

const SCRIPT = `const $=(s,r=document)=>r.querySelector(s),part=$("#part");let last=part.innerHTML;
function counts(){const c=$("template[data-calls]",part);if(!c)return;$("#call").hidden=c.dataset.calls==="0";const n=$("#n");n.textContent=c.dataset.notes;n.hidden=c.dataset.notes==="0"}counts();
setInterval(async()=>{if(document.hidden||$("dialog[open]"))return;try{const u=new URL(location.href);u.pathname="/app/part";const r=await fetch(u);if(!r.ok)return;const h=await r.text();if(h!==last){const g=$(".grid",part),x=g?g.scrollLeft:0;part.innerHTML=last=h;if($(".grid",part))$(".grid",part).scrollLeft=x;last=h;counts()}}catch{}},2500);
document.addEventListener("click",e=>{const b=e.target.closest("[data-open],[data-close],button.ev");if(!b)return;if(b.dataset.open){const d=$("#"+b.dataset.open);$("[name=date]",d).value=b.dataset.date;d.showModal()}else if("close" in b.dataset)b.closest("dialog").close();else{const d=$("#one");$("[data-t]",d).textContent=b.dataset.title+" · "+b.dataset.who;$("[data-w]",d).textContent=b.dataset.when;$("[name=id]",d).value=b.dataset.id;d.showModal()}});`;

export async function appPage(v: Visit, view: View) {
  const t = WORDS[v.lang];
  const good = ["booked", "dropped", "marked"].includes(v.msg ?? "");
  const text = v.msg && v.msg in { booked: 1, dropped: 1, marked: 1, full: 1, bad: 1 } ? t[v.msg as "booked"] : "";
  return frame(`${t[view]} · ${v.b.name[v.lang]} · Nefelibot`, v.lang, `<header><div class="bar">${businessPick(v, view)}<a href="/" aria-label="Nefelibot"><img class="logo" src="/logo.svg" alt="Nefelibot"></a><div class="right"><span class="call" id="call" hidden><u><b></b><b></b><b></b></u>${t.onCall}</span>${langSwitch(v.lang, v.url)}${v.owner ? `<form method="post" action="/logout"><button class="btn quiet small">${t.signOut}</button></form>` : ""}</div></div>
<nav>${VIEWS.map((x) => `<a href="${link(v, { view: x })}"${x === view ? ' class="on" aria-current="page"' : ""}>${t[x]}${x === "messages" ? '<i id="n" hidden></i>' : ""}</a>`).join("")}</nav></header>
<main>${v.owner ? "" : `<div class="demo"><span>${t.demoBar}</span><a href="/login">${t.signIn}</a></div>`}${text ? `<div class="note${good ? " good" : ""}" role="status">${text}</div>` : ""}<div id="part">${await part(v, view)}</div></main>${dialogs(v)}<script>${SCRIPT}</script>`);
}

export function loginPage(lang: Lang, url: URL, o: { error?: "wrong" | "tooMany"; ready: boolean; demo: boolean; email?: string }) {
  const t = WORDS[lang];
  return frame(`${t.signIn} · Nefelibot`, lang, `<div class="gate"><img class="wave" src="/wave.svg" alt=""><main class="card" style="display:block">
<div class="top">${langSwitch(lang, url)}</div><img class="logo" src="/logo.svg" alt="Nefelibot"><p class="tag">${t.tagline}</p><h1>${t.signIn}</h1>
${o.ready ? `<form method="post" action="/login">${o.error ? `<div class="note" role="alert">${t[o.error]}</div>` : ""}<label>${t.email}<input name="email" type="email" autocomplete="username" value="${esc(o.email ?? "")}" required></label><label>${t.password}<input name="password" type="password" autocomplete="current-password" required></label><label class="check"><input type="checkbox" name="stay" value="1" checked>${t.stay}</label><button class="btn">${t.signIn}</button></form>` : `<p class="note" style="margin-top:22px">${t.notSet}</p>`}
${o.demo ? `<div class="or"><a class="btn quiet" href="/app">${t.look}</a><span class="soft">${t.noAccount}</span></div>` : ""}</main></div>${installButton(lang)}`);
}

export function setupPage(lang: Lang, url: URL, key: string, email: string, error?: "short" | "differ") {
  const t = WORDS[lang];
  const field = (name: string, label: string) => `<label>${label}<input name="${name}" type="password" autocomplete="new-password" minlength="10" maxlength="200" required></label>`;
  return frame(`${t.choose} · Nefelibot`, lang, `<div class="gate"><img class="wave" src="/wave.svg" alt=""><main class="card" style="display:block">
<div class="top">${langSwitch(lang, url)}</div><img class="logo" src="/logo.svg" alt="Nefelibot"><h1>${t.choose}</h1><p class="tag">${t.chooseHint}</p>
<form method="post" action="/setup">${error ? `<div class="note" role="alert">${t[error]}</div>` : ""}<input type="hidden" name="key" value="${esc(key)}"><label>${t.email}<input type="email" autocomplete="username" value="${esc(email)}" readonly></label>${field("password", t.password)}${field("again", t.again)}<button class="btn">${t.keep}</button></form></main></div>`);
}

const FILM = "0ikPR4S73co";

export function homePage(lang: Lang, url: URL) {
  const t = WORDS[lang];
  const more = `https://pilotflow.eu/${lang === "de" ? "de" : "en"}/nefeli`;
  return frame("Nefelibot", lang, `<header><div class="bar home"><span></span><img class="logo" src="/logo.svg" alt="Nefelibot"><div class="right">${langSwitch(lang, url)}<a class="btn quiet small" href="/login">${t.signIn}</a></div></div></header>
<main><section class="intro"><div><h1>${t.homeTitle}</h1><p>${t.homeText}</p><div class="acts"><a class="btn" href="/app">${t.openCalendar}</a><a class="btn quiet" href="${more}#contact">${t.bookDemo}</a></div></div>
<div class="film"><a href="https://youtu.be/${FILM}" id="film"><img src="/film.jpg" alt="" width="1280" height="720"><span class="play"><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>${t.watch}</span></a><p class="soft">${t.filmNote}</p></div></section>
<ul class="facts">${t.facts.map(([a, b]) => `<li class="card"><h2>${a}</h2><p class="soft">${b}</p></li>`).join("")}</ul>
<section class="card trade"><h2>${t.trades}</h2><p class="soft">${t.tradesHint}</p><div class="trades">${BUSINESSES.map((b) => `<a href="/app?b=${b.id}${b.way === "callback" ? "&view=messages" : ""}"><b>${esc(b.name[lang])}</b><span class="soft">${esc(cap(b.trade[lang]))} · ${t.ways[b.way]}</span></a>`).join("")}</div></section>
<p class="soft">${t.fine} <a href="${more}">Pilot Flow</a> · <a href="https://github.com/pilotflowav/nefelibot">${t.source}</a></p></main>
<script>film.onclick=e=>{e.preventDefault();const f=document.createElement("iframe");f.src="https://www.youtube-nocookie.com/embed/${FILM}?autoplay=1&rel=0&hl=${lang}";f.allow="autoplay; fullscreen; encrypted-media; picture-in-picture";f.allowFullscreen=true;f.title="Nefelibot";film.replaceWith(f);f.focus()}</script>${installButton(lang)}`);
}
