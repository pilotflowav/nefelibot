/** Everything the web pages say, in three languages. */
import type { Lang } from "./businesses.js";

const en = {
  tagline: "AI phone receptionist for small businesses", signIn: "Sign in", email: "Email", password: "Password", stay: "Keep me signed in", wrong: "Email or password is not correct.", tooMany: "Too many tries. Please wait 15 minutes.",
  notSet: "Sign-in is not set up yet. Set OWNER_EMAIL and OWNER_PASSWORD.", look: "Look around the demo", noAccount: "No account needed", signOut: "Sign out",
  calendar: "Calendar", messages: "Messages", customers: "Customers", business: "Business", day: "Day", week: "Week", today: "Today", back: "Earlier", on: "Later",
  demoBar: "Demo view. Names and numbers are hidden, and nothing can be changed.", onCall: "On a call now", newBooking: "New booking", closed: "Closed",
  byPhone: { en: "By phone, in English", de: "By phone, in German", el: "By phone, in Greek" }, cancelled: "Cancelled", people: (n: number) => (n === 1 ? "1 person" : `${n} people`), table: (n: number) => `Table for ${n}`,
  noMessages: "No messages yet.", noMessagesHint: "When a caller leaves a message, it appears here.", hidden: "Only the owner can read the message.", jobKind: "Call back", noteKind: "Message", done: "Done", area: "Area",
  noCustomers: "No customers yet.", noCustomersHint: "Everyone who books by phone appears here.", name: "Name", phone: "Phone", visits: "Bookings", next: "Next", none: "None", search: "Search",
  what: "Service", who: "With", when: "When", date: "Date", time: "Time", party: "People", save: "Book", cancel: "Cancel booking", closeIt: "Close", sure: "Cancel this booking? The customer is not told automatically.",
  full: "That time is not free.", booked: "Booked.", dropped: "Cancelled.", marked: "Marked as done.", bad: "Please check the details.",
  hours: "Opening hours", services: "What callers can ask for", voice: "Voice", way: "Takes", ways: { appointments: "Appointments", tables: "Tables", classes: "Classes", callback: "Callback requests" }, address: "Address", seats: "Seats", places: "places", fromCode: "These settings live in the code, in src/businesses.ts.", minutes: "min",
  noCalendar: "This business takes callback requests, not bookings.", noCalendarHint: "See Messages.",
  callTitle: "Call Nefeli", callText: "She answers the phone for a small business, in English, German or Greek. Your booking appears in the calendar while you talk.",
  steps: ["Press 1 for English, 2 for German or 3 for Greek. You can also just ask.", "Say “I'd like a haircut on Tuesday afternoon.”", "Choose a time, give a first name and say yes.", "Call again and say “I want to cancel.”"],
  trades: "One receptionist, four professions", key: "key", tradesHint: "Press the key during the call to switch.", openCalendar: "Open the calendar", soon: "Phone number coming soon", source: "Source code", fine: "These are invented businesses. You talk to a computer, so please don't share private information.",
};
type Words = typeof en;

const de: Words = {
  tagline: "KI-Telefonassistentin für kleine Betriebe", signIn: "Anmelden", email: "E-Mail", password: "Passwort", stay: "Angemeldet bleiben", wrong: "E-Mail oder Passwort stimmt nicht.", tooMany: "Zu viele Versuche. Bitte warten Sie 15 Minuten.",
  notSet: "Die Anmeldung ist noch nicht eingerichtet. Setzen Sie OWNER_EMAIL und OWNER_PASSWORD.", look: "Demo ansehen", noAccount: "Ohne Konto", signOut: "Abmelden",
  calendar: "Kalender", messages: "Nachrichten", customers: "Kunden", business: "Betrieb", day: "Tag", week: "Woche", today: "Heute", back: "Früher", on: "Später",
  demoBar: "Demo-Ansicht. Namen und Nummern sind verborgen, Änderungen sind nicht möglich.", onCall: "Telefoniert gerade", newBooking: "Neue Buchung", closed: "Geschlossen",
  byPhone: { en: "Per Telefon, auf Englisch", de: "Per Telefon, auf Deutsch", el: "Per Telefon, auf Griechisch" }, cancelled: "Storniert", people: (n) => (n === 1 ? "1 Person" : `${n} Personen`), table: (n) => `Tisch für ${n}`,
  noMessages: "Noch keine Nachrichten.", noMessagesHint: "Hinterlässt jemand eine Nachricht, erscheint sie hier.", hidden: "Nur der Betrieb kann die Nachricht lesen.", jobKind: "Rückruf", noteKind: "Nachricht", done: "Erledigt", area: "Ort",
  noCustomers: "Noch keine Kunden.", noCustomersHint: "Wer am Telefon bucht, erscheint hier.", name: "Name", phone: "Telefon", visits: "Buchungen", next: "Nächste", none: "Keine", search: "Suchen",
  what: "Leistung", who: "Bei", when: "Wann", date: "Datum", time: "Uhrzeit", party: "Personen", save: "Buchen", cancel: "Buchung stornieren", closeIt: "Schließen", sure: "Diese Buchung stornieren? Der Kunde wird nicht automatisch informiert.",
  full: "Diese Zeit ist nicht frei.", booked: "Gebucht.", dropped: "Storniert.", marked: "Als erledigt markiert.", bad: "Bitte prüfen Sie die Angaben.",
  hours: "Öffnungszeiten", services: "Wonach Anrufer fragen können", voice: "Stimme", way: "Nimmt an", ways: { appointments: "Termine", tables: "Tische", classes: "Kurse", callback: "Rückrufwünsche" }, address: "Adresse", seats: "Plätze", places: "Plätze", fromCode: "Diese Einstellungen stehen im Code, in src/businesses.ts.", minutes: "Min.",
  noCalendar: "Dieser Betrieb nimmt Rückrufwünsche an, keine Buchungen.", noCalendarHint: "Siehe Nachrichten.",
  callTitle: "Rufen Sie Nefeli an", callText: "Sie geht für einen kleinen Betrieb ans Telefon, auf Deutsch, Englisch oder Griechisch. Ihre Buchung erscheint im Kalender, während Sie sprechen.",
  steps: ["Drücken Sie 1 für Englisch, 2 für Deutsch oder 3 für Griechisch. Sie können auch einfach fragen.", "Sagen Sie: „Ich möchte einen Haarschnitt am Dienstagnachmittag.“", "Wählen Sie eine Zeit, nennen Sie einen Vornamen und sagen Sie Ja.", "Rufen Sie noch einmal an und sagen Sie: „Ich möchte stornieren.“"],
  trades: "Eine Assistentin, vier Berufe", key: "Taste", tradesHint: "Drücken Sie die Taste während des Anrufs.", openCalendar: "Kalender öffnen", soon: "Telefonnummer folgt", source: "Quellcode", fine: "Diese Betriebe sind erfunden. Sie sprechen mit einem Computer, nennen Sie bitte nichts Privates.",
};

const el: Words = {
  tagline: "Τηλεφωνική βοηθός AI για μικρές επιχειρήσεις", signIn: "Σύνδεση", email: "Email", password: "Κωδικός πρόσβασης", stay: "Να παραμείνω συνδεδεμένος/η", wrong: "Το email ή ο κωδικός δεν είναι σωστά.", tooMany: "Πολλές προσπάθειες. Περιμένετε 15 λεπτά.",
  notSet: "Η σύνδεση δεν έχει ρυθμιστεί ακόμα. Ορίστε OWNER_EMAIL και OWNER_PASSWORD.", look: "Δείτε το demo", noAccount: "Χωρίς λογαριασμό", signOut: "Αποσύνδεση",
  calendar: "Ημερολόγιο", messages: "Μηνύματα", customers: "Πελάτες", business: "Επιχείρηση", day: "Ημέρα", week: "Εβδομάδα", today: "Σήμερα", back: "Πριν", on: "Μετά",
  demoBar: "Προβολή demo. Ονόματα και αριθμοί είναι κρυμμένα και τίποτα δεν αλλάζει.", onCall: "Μιλάει τώρα", newBooking: "Νέα κράτηση", closed: "Κλειστά",
  byPhone: { en: "Από τηλέφωνο, στα αγγλικά", de: "Από τηλέφωνο, στα γερμανικά", el: "Από τηλέφωνο, στα ελληνικά" }, cancelled: "Ακυρώθηκε", people: (n) => (n === 1 ? "1 άτομο" : `${n} άτομα`), table: (n) => (n === 1 ? "Τραπέζι για 1 άτομο" : `Τραπέζι για ${n} άτομα`),
  noMessages: "Κανένα μήνυμα ακόμα.", noMessagesHint: "Όταν κάποιος αφήσει μήνυμα, θα εμφανιστεί εδώ.", hidden: "Το μήνυμα το διαβάζει μόνο η επιχείρηση.", jobKind: "Επανάκληση", noteKind: "Μήνυμα", done: "Έγινε", area: "Περιοχή",
  noCustomers: "Κανένας πελάτης ακόμα.", noCustomersHint: "Όποιος κλείνει από το τηλέφωνο εμφανίζεται εδώ.", name: "Όνομα", phone: "Τηλέφωνο", visits: "Κρατήσεις", next: "Επόμενη", none: "Καμία", search: "Αναζήτηση",
  what: "Υπηρεσία", who: "Με", when: "Πότε", date: "Ημερομηνία", time: "Ώρα", party: "Άτομα", save: "Κράτηση", cancel: "Ακύρωση κράτησης", closeIt: "Κλείσιμο", sure: "Να ακυρωθεί η κράτηση; Ο πελάτης δεν ειδοποιείται αυτόματα.",
  full: "Αυτή η ώρα δεν είναι ελεύθερη.", booked: "Έγινε η κράτηση.", dropped: "Ακυρώθηκε.", marked: "Σημειώθηκε ότι έγινε.", bad: "Ελέγξτε τα στοιχεία.",
  hours: "Ωράριο", services: "Τι μπορούν να ζητήσουν", voice: "Φωνή", way: "Δέχεται", ways: { appointments: "Ραντεβού", tables: "Τραπέζια", classes: "Μαθήματα", callback: "Αιτήματα επανάκλησης" }, address: "Διεύθυνση", seats: "Θέσεις", places: "θέσεις", fromCode: "Οι ρυθμίσεις βρίσκονται στον κώδικα, στο src/businesses.ts.", minutes: "λεπτά",
  noCalendar: "Αυτή η επιχείρηση δέχεται αιτήματα επανάκλησης, όχι κρατήσεις.", noCalendarHint: "Δείτε τα Μηνύματα.",
  callTitle: "Καλέστε τη Νεφέλη", callText: "Απαντά στο τηλέφωνο μιας μικρής επιχείρησης, στα ελληνικά, αγγλικά ή γερμανικά. Η κράτησή σας εμφανίζεται στο ημερολόγιο όσο μιλάτε.",
  steps: ["Πατήστε 1 για αγγλικά, 2 για γερμανικά ή 3 για ελληνικά. Μπορείτε και απλώς να το ζητήσετε.", "Πείτε «Θέλω ένα κούρεμα την Τρίτη το απόγευμα».", "Διαλέξτε ώρα, πείτε ένα μικρό όνομα και απαντήστε ναι.", "Καλέστε ξανά και πείτε «Θέλω να ακυρώσω»."],
  trades: "Μία βοηθός, τέσσερα επαγγέλματα", key: "πλήκτρο", tradesHint: "Πατήστε το πλήκτρο όσο μιλάτε.", openCalendar: "Άνοιγμα ημερολογίου", soon: "Ο αριθμός ανακοινώνεται σύντομα", source: "Πηγαίος κώδικας", fine: "Οι επιχειρήσεις είναι φανταστικές. Μιλάτε με υπολογιστή, γι' αυτό μη δίνετε προσωπικές πληροφορίες.",
};

export const WORDS: Record<Lang, Words> = { en, de, el };
