/** Try a conversation by typing: npm run talk -- de lemoni-taverna */
import { createInterface } from "node:readline/promises";
import { businessById, BUSINESSES, LANGS, type Lang } from "./businesses.js";
import { Dialogue } from "./dialogue.js";
import { database, Store } from "./store.js";
import { newTalk } from "./talk-state.js";
import { understand } from "./understand.js";

const [lang = "en", id = BUSINESSES[0].id] = process.argv.slice(2);
if (!LANGS.includes(lang as Lang) || !businessById(id)) throw new Error(`Use: npm run talk -- ${LANGS.join("|")} ${BUSINESSES.map((b) => b.id).join("|")}`);
const d = new Dialogue(newTalk(id, lang as Lang, businessById(id)!.voice, "+15550100"), new Store(await database()));
const io = createInterface({ input: process.stdin, output: process.stdout });
console.log(await d.hello());
while (!d.t.over) {
  const said = await io.question("> ");
  const r = await d.answer(said, await understand(said, { business: d.business, lang: d.t.lang, today: d.today, asking: d.t.stage }));
  console.log(r.say);
  for (const t of r.texts) console.log(`   SMS: ${t.body}`);
}
io.close();
process.exit(0);
