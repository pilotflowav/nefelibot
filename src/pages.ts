/** Two plain web pages: a public demo board with masked names, and the owner's board. */
import { BUSINESSES, type Business } from "./businesses.js";
import { sayWhen } from "./clock.js";
import type { Store } from "./store.js";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const LATIN: Record<string, string> = Object.fromEntries("αa βv γg δd εe ζz ηi θth ιi κk λl μm νn ξx οo πp ρr σs ςs τt υy φf χch ψps ωo".split(" ").map((x) => [x[0], x.slice(1)]));
const initial = (n: string) => { const c = n.trim().normalize("NFD")[0]?.toLowerCase() ?? ""; return (LATIN[c] ?? c).toUpperCase(); };
const LANGUAGE = { en: "English", de: "German", el: "Greek" };

const CSS = `*{box-sizing:border-box}body{margin:0;background:#eef3fb;color:#14213d;font:17px/1.5 Inter,"Avenir Next","Segoe UI",Roboto,"Noto Sans","DejaVu Sans",sans-serif}
main{max-width:1000px;margin:0 auto;padding:36px 22px 60px}h1{font-size:40px;line-height:1.1;margin:0 0 10px;letter-spacing:-.02em}h2{font-size:22px;margin:34px 0 12px}p{margin:0 0 10px;max-width:64ch}
.num{display:inline-block;margin:14px 0 8px;font-size:32px;font-weight:700;color:#14213d;text-decoration:none;border-bottom:4px solid #ff6b4a}
ol{padding-left:22px;margin:10px 0}nav{display:flex;flex-wrap:wrap;gap:8px;margin:28px 0 0}nav a{padding:10px 16px;border-radius:99px;background:#fff;color:#14213d;text-decoration:none;font-weight:600}nav a.on{background:#14213d;color:#fff}
ul.rows{list-style:none;padding:0;margin:0;display:grid;gap:10px}ul.rows li{background:#fff;border-radius:14px;padding:16px 20px;display:grid;grid-template-columns:1.5fr 1.4fr .8fr 225px;gap:14px;align-items:center}
li b{font-size:19px}li.new{outline:3px solid #ff6b4a}li.gone{opacity:.55}li.gone b{text-decoration:line-through}.tag{justify-self:end;padding:5px 12px;border-radius:99px;background:#e2ecff;font-weight:600;font-size:15px;white-space:nowrap}.new .tag{background:#ffe3dc}
small,.soft{color:#51617f}.empty{background:#fff;border-radius:14px;padding:22px;color:#51617f}@media(max-width:700px){h1{font-size:31px}ul.rows li{grid-template-columns:1fr}.tag{justify-self:start}}`;

export async function rows(b: Business, store: Store, open: boolean) {
  const { bookings, notes } = await store.board(b.id);
  const list = bookings.map((x) => {
    const gone = x.state === "cancelled";
    const what = b.way === "tables" ? `Table for ${x.size}` : (b.items.find((i) => i.id === x.item)?.words.en[0] ?? x.item);
    const who = open ? `${esc(x.name)}<br><small>${esc(x.phone)}</small>` : `${esc(initial(x.name))}•••<br><small>phone ••• ${esc(x.phone.slice(-2))}</small>`;
    return `<li class="${gone ? "gone" : x.fresh ? "new" : ""}"><b>${esc(sayWhen(x.start, b.zone, "en"))}</b><span>${esc(what[0].toUpperCase() + what.slice(1))}${b.way === "appointments" ? ` with ${esc(x.resource)}` : ""}</span><span>${who}</span><span class="tag">${gone ? "Cancelled by phone" : x.fresh ? `New, by phone in ${LANGUAGE[x.lang]}` : "Booked"}</span></li>`;
  });
  const messages = notes.map((n) => `<li><b>${open ? esc(n.name ?? "") : "Message for the owner"}</b><span>${open ? esc(n.body) : "The text is only shown to the owner."}</span><span>${open ? esc(n.phone ?? "") : ""}</span><span class="tag">${n.kind === "job" ? "Call back" : "Message"}</span></li>`);
  return list.length || messages.length ? `<ul class="rows">${[...list, ...messages].join("")}</ul>` : `<div class="empty">No bookings yet. Call and make the first one.</div>`;
}

const shell = (title: string, body: string) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>${CSS}</style></head><body><main>${body}</main></body></html>`;
const tabs = (b: Business, path: string) => `<nav>${BUSINESSES.map((x, i) => `<a href="${path}?b=${x.id}"${x === b ? ' class="on"' : ""}>${esc(x.trade.en[0].toUpperCase() + x.trade.en.slice(1))} <small style="color:inherit;opacity:.7">key ${i + 4}</small></a>`).join("")}</nav>`;
const live = (path: string, b: Business) => `<script>setInterval(async()=>{try{const r=await fetch("${path}/rows?b=${b.id}");if(r.ok)document.getElementById("rows").innerHTML=await r.text()}catch{}},3000)</script>`;

export async function demoPage(b: Business, store: Store, phone: string, hint = "") {
  return shell("Nefelibot demo", `<h1>Call Nefelibot</h1><p>An AI receptionist answers the phone for a small business, in English, German or Greek. Your booking appears here while you talk.</p>
${phone ? `<a class="num" href="tel:${esc(phone)}">${esc(phone)}</a>` : `<p class="num">Phone number coming soon</p>`}
<ol>${hint ? `<li>${esc(hint)}</li>` : ""}<li>Press 1 for English, 2 for German or 3 for Greek. You can also just ask.</li><li>Say “I'd like a haircut on Tuesday afternoon.”</li><li>Choose a time, give a first name and say yes.</li><li>Call again and say “I want to cancel.”</li></ol>
<p class="soft">Press 4 to 7 during the call to try another profession.</p>${tabs(b, "/")}
<h2>${esc(b.name.en)}</h2><div id="rows">${await rows(b, store, false)}</div>
<p class="soft" style="margin-top:24px">These are demo businesses. Names and numbers are hidden here. You are talking to a computer; please don't share private information.</p>${live("", b)}`);
}
export async function ownerPage(b: Business, store: Store) {
  return shell("Nefelibot for owners", `<h1>${esc(b.name.en)}</h1><p>Bookings and messages from the phone.</p>${tabs(b, "/owner")}<h2>Latest</h2><div id="rows">${await rows(b, store, true)}</div>${live("/owner", b)}`);
}
