/** Every sentence Nefelibot can say or text. The language model never writes to a caller. */
import type { Business, Lang, Voice } from "./businesses.js";

const or = (l: string[], w: string) => (l.length < 2 ? (l[0] ?? "") : `${l.slice(0, -1).join(", ")} ${w} ${l.at(-1)}`);
const NAME: Record<Voice, Record<Lang, string>> = {
  nefeli: { en: "Nefeli", de: "Nefeli, die KI-Telefonassistentin", el: "η Νεφέλη, η ψηφιακή βοηθός" },
  vassily: { en: "Vassily", de: "Vassily, der KI-Telefonassistent", el: "ο Βασίλης, ο ψηφιακός βοηθός" },
};

export type Lines = {
  hello(b: Business, v: Voice): string; until: string; hint: string; switched: string; help: string; missed: string; still: string; bye: string; silent: string; limit: string; trouble: string;
  item(l: string[]): string; day: string; party: string; time: string; name: string; which: string; change: string; more: string;
  offer(day: string, times: string[]): string; other(day: string, times: string[]): string; full: string; taken: string; tooMany(n: number): string;
  confirm(what: string, who: string | null, when: string, name: string): string; table(n: number): string; booked: string; bookedNoText: string;
  none: string; drop(what: string, when: string): string; dropped: string; kept: string;
  price(l: { item: string; price: number }[]): string; noPrice(owner: string): string; address(a: string): string; hours(l: { days: string; time: string }[]): string;
  note(owner: string): string; problem: string; area: string; noted(owner: string): string; wait: string; waiting: string;
  sms: { booked(b: string, what: string, when: string): string; dropped(b: string, when: string): string; soon(b: string, what: string, when: string): string; free(b: string, when: string): string };
};

export const SAY: Record<Lang, Lines> = {
  en: {
    hello: (b, v) => `Hello, ${b.name.en}. This is ${NAME[v].en}, the AI receptionist. How can I help you?`,
    until: "to", hint: "For English, press 1.", switched: "Sure, let's speak English.", help: "How can I help you?", missed: "Sorry, I didn't catch that.", still: "Are you still there?",
    bye: "Thank you for calling. Goodbye!", silent: "I can't hear you, so I'll hang up now. Please call again any time.", limit: "We've reached the time limit for this call. Please call again. Goodbye!", trouble: "Sorry, something went wrong on my side. Could you say that again?",
    item: (l) => `What would you like: ${or(l, "or")}?`, day: "Which day suits you?", party: "For how many people?", time: "What time would you like?", name: "What name should I put it under?", which: "Which one suits you?", change: "No problem. What should I change?", more: "Anything else?",
    offer: (d, t) => (t.length > 1 ? `On ${d} I have ${or(t, "or")}. Which one suits you?` : `On ${d} I have ${t[0]}. Does that work?`),
    other: (d, t) => `That time isn't free. The closest I have is ${d}, ${or(t, "or")}. ${t.length > 1 ? "Which one suits you?" : "Does that work?"}`,
    full: "I'm sorry, there is nothing free then. Shall I put you on the waiting list?", taken: "I'm sorry, that time was just taken.", tooMany: (n) => `For groups of more than ${n}, the owner will call you back.`,
    confirm: (what, who, when, name) => `${what}${who ? ` with ${who}` : ""}, ${when}, for ${name}. Is that right?`, table: (n) => `A table for ${n}`,
    booked: "Great, you're booked. I'll text you a confirmation. Anything else?", bookedNoText: "Great, you're booked. Anything else?",
    none: "I can't find a booking under this phone number. Anything else?", drop: (w, t) => `You have a booking: ${w}, ${t}. Shall I cancel it?`, dropped: "It's cancelled. Anything else?", kept: "All right, I'll leave it as it is. Anything else?",
    price: (l) => `${or(l.map((x) => `a ${x.item} is ${x.price} euros`), "and")}.`, noPrice: (o) => `${o} gives prices personally.`, address: (a) => `The address is ${a}.`, hours: (l) => `We're open ${l.map((x) => `${x.days} ${x.time}`).join(", ")}.`,
    note: (o) => `Of course. What should I tell ${o}?`, problem: "Please tell me briefly what the problem is.", area: "Which area are you in?", noted: (o) => `Thank you. ${o} will call you back. Anything else?`, wait: "All right.", waiting: "You're on the waiting list. I'll text you if a place opens. Anything else?",
    sms: { booked: (b, w, t) => `${b}: ${w}, ${t}. To cancel, just call this number.`, dropped: (b, t) => `${b}: Your booking on ${t} is cancelled.`, soon: (b, w, t) => `${b}: Reminder: ${w}, ${t}. To cancel, just call.`, free: (b, t) => `${b}: A place is free on ${t}. Call us to book it.` },
  },
  de: {
    hello: (b, v) => `Guten Tag, ${b.name.de}. Hier ist ${NAME[v].de}. Wie kann ich Ihnen helfen?`,
    until: "bis", hint: "Für Deutsch drücken Sie die 2.", switched: "Gerne, wir können Deutsch sprechen.", help: "Wie kann ich Ihnen helfen?", missed: "Entschuldigung, das habe ich nicht verstanden.", still: "Sind Sie noch da?",
    bye: "Vielen Dank für Ihren Anruf. Auf Wiederhören!", silent: "Ich kann Sie nicht hören und lege jetzt auf. Rufen Sie gerne wieder an.", limit: "Die Zeit für diesen Anruf ist um. Bitte rufen Sie noch einmal an. Auf Wiederhören!", trouble: "Entschuldigung, bei mir ist etwas schiefgegangen. Können Sie das wiederholen?",
    item: (l) => `Was darf es sein: ${or(l, "oder")}?`, day: "Welcher Tag passt Ihnen?", party: "Für wie viele Personen?", time: "Um wie viel Uhr?", name: "Auf welchen Namen darf ich das eintragen?", which: "Was passt Ihnen am besten?", change: "Kein Problem. Was soll ich ändern?", more: "Kann ich sonst noch etwas für Sie tun?",
    offer: (d, t) => (t.length > 1 ? `Am ${d} habe ich ${or(t, "oder")} frei. Was passt Ihnen am besten?` : `Am ${d} habe ich ${t[0]} frei. Passt das?`),
    other: (d, t) => `Diese Zeit ist leider nicht frei. Am nächsten dran ist ${d}, ${or(t, "oder")}. ${t.length > 1 ? "Was passt Ihnen am besten?" : "Passt das?"}`,
    full: "Da ist leider nichts frei. Soll ich Sie auf die Warteliste setzen?", taken: "Diese Zeit wurde leider gerade vergeben.", tooMany: (n) => `Bei mehr als ${n} Personen rufen wir Sie persönlich zurück.`,
    confirm: (what, who, when, name) => `${what}${who ? ` bei ${who}` : ""}, ${when}, auf den Namen ${name}. Ist das richtig?`, table: (n) => (n === 1 ? "Ein Tisch für eine Person" : `Ein Tisch für ${n} Personen`),
    booked: "Sehr gut, das ist eingetragen. Sie bekommen eine Bestätigung per SMS. Kann ich sonst noch etwas für Sie tun?", bookedNoText: "Sehr gut, das ist eingetragen. Kann ich sonst noch etwas für Sie tun?",
    none: "Unter dieser Telefonnummer finde ich keine Buchung. Kann ich sonst noch etwas für Sie tun?", drop: (w, t) => `Sie haben eine Buchung: ${w}, ${t}. Soll ich sie stornieren?`, dropped: "Die Buchung ist storniert. Kann ich sonst noch etwas für Sie tun?", kept: "Gut, dann bleibt alles, wie es ist. Kann ich sonst noch etwas für Sie tun?",
    price: (l) => `${or(l.map((x) => `${x.item} kostet ${x.price} Euro`), "und")}.`, noPrice: (o) => `Preise nennt ${o} Ihnen persönlich.`, address: (a) => `Die Adresse ist ${a}.`, hours: (l) => `Wir haben geöffnet: ${l.map((x) => `${x.days} ${x.time}`).join(", ")}.`,
    note: (o) => `Gerne. Was soll ich ${o} ausrichten?`, problem: "Bitte sagen Sie mir kurz, worum es geht.", area: "In welchem Stadtteil sind Sie?", noted: (o) => `Danke. ${o} ruft Sie zurück. Kann ich sonst noch etwas für Sie tun?`, wait: "In Ordnung.", waiting: "Sie stehen auf der Warteliste. Ich schreibe Ihnen eine SMS, wenn etwas frei wird. Kann ich sonst noch etwas für Sie tun?",
    sms: { booked: (b, w, t) => `${b}: ${w}, ${t}. Zum Stornieren einfach diese Nummer anrufen.`, dropped: (b, t) => `${b}: Ihre Buchung am ${t} ist storniert.`, soon: (b, w, t) => `${b}: Erinnerung: ${w}, ${t}. Zum Stornieren einfach anrufen.`, free: (b, t) => `${b}: Am ${t} ist ein Platz frei. Rufen Sie uns an, um ihn zu buchen.` },
  },
  el: {
    hello: (b, v) => `Γεια σας, ${b.name.el}. Είμαι ${NAME[v].el}. Πώς μπορώ να σας βοηθήσω;`,
    until: "έως", hint: "Για ελληνικά, πατήστε 3.", switched: "Βεβαίως, μιλάμε ελληνικά.", help: "Πώς μπορώ να σας βοηθήσω;", missed: "Συγγνώμη, δεν το κατάλαβα.", still: "Με ακούτε;",
    bye: "Ευχαριστούμε που καλέσατε. Γεια σας!", silent: "Δεν σας ακούω, οπότε θα κλείσω. Καλέστε μας ξανά όποτε θέλετε.", limit: "Τελείωσε ο χρόνος της κλήσης. Καλέστε μας ξανά. Γεια σας!", trouble: "Συγγνώμη, κάτι πήγε στραβά. Μπορείτε να το επαναλάβετε;",
    item: (l) => `Τι θα θέλατε: ${or(l, "ή")};`, day: "Ποια μέρα σας βολεύει;", party: "Για πόσα άτομα;", time: "Τι ώρα θα θέλατε;", name: "Σε ποιο όνομα να το γράψω;", which: "Ποια ώρα σας βολεύει;", change: "Κανένα πρόβλημα. Τι να αλλάξω;", more: "Θέλετε κάτι άλλο;",
    offer: (d, t) => (t.length > 1 ? `${d} έχω ${or(t, "ή")}. Ποια ώρα σας βολεύει;` : `${d} έχω ${t[0]}. Σας βολεύει;`),
    other: (d, t) => `Αυτή η ώρα δεν είναι ελεύθερη. Το πιο κοντινό που έχω είναι ${d}, ${or(t, "ή")}. ${t.length > 1 ? "Ποια ώρα σας βολεύει;" : "Σας βολεύει;"}`,
    full: "Δυστυχώς δεν υπάρχει κάτι ελεύθερο τότε. Να σας βάλω στη λίστα αναμονής;", taken: "Συγγνώμη, αυτή η ώρα μόλις κλείστηκε.", tooMany: (n) => `Για περισσότερα από ${n} άτομα θα σας καλέσουμε εμείς.`,
    confirm: (what, who, when, name) => `${what}${who ? ` με ${who}` : ""}, ${when}, στο όνομα ${name}. Σωστά;`, table: (n) => (n === 1 ? "Τραπέζι για ένα άτομο" : `Τραπέζι για ${n} άτομα`),
    booked: "Ωραία, το έκλεισα. Θα σας έρθει επιβεβαίωση με SMS. Θέλετε κάτι άλλο;", bookedNoText: "Ωραία, το έκλεισα. Θέλετε κάτι άλλο;",
    none: "Δεν βρίσκω κράτηση σε αυτόν τον αριθμό. Θέλετε κάτι άλλο;", drop: (w, t) => `Έχετε μία κράτηση: ${w}, ${t}. Να την ακυρώσω;`, dropped: "Η κράτηση ακυρώθηκε. Θέλετε κάτι άλλο;", kept: "Εντάξει, το αφήνω όπως είναι. Θέλετε κάτι άλλο;",
    price: (l) => `${l.map((x) => `${x.item}: ${x.price} ευρώ`).join(", ")}.`, noPrice: (o) => `Για τιμές θα σας μιλήσει ${o}.`, address: (a) => `Η διεύθυνση είναι ${a}.`, hours: (l) => `Είμαστε ανοιχτά ${l.map((x) => `${x.days} ${x.time}`).join(", ")}.`,
    note: () => "Βεβαίως. Τι μήνυμα να αφήσω;", problem: "Πείτε μου σύντομα τι πρόβλημα έχετε.", area: "Σε ποια περιοχή είστε;", noted: (o) => `Ευχαριστώ. Θα σας καλέσει ${o}. Θέλετε κάτι άλλο;`, wait: "Εντάξει.", waiting: "Σας έβαλα στη λίστα αναμονής. Θα σας έρθει SMS αν ελευθερωθεί θέση. Θέλετε κάτι άλλο;",
    sms: { booked: (b, w, t) => `${b}: ${w}, ${t}. Για ακύρωση, καλέστε αυτόν τον αριθμό.`, dropped: (b, t) => `${b}: Η κράτησή σας, ${t}, ακυρώθηκε.`, soon: (b, w, t) => `${b}: Υπενθύμιση: ${w}, ${t}. Για ακύρωση, καλέστε μας.`, free: (b, t) => `${b}: Ελευθερώθηκε θέση, ${t}. Καλέστε μας για να την κλείσετε.` },
  },
};
