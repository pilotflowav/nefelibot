/** Everything the web pages say, in three languages. */
import type { Lang } from "./businesses.js";

const en = {
  tagline: "AI phone receptionist for small businesses", signIn: "Sign in", email: "Email", password: "Password", stay: "Keep me signed in", wrong: "Email or password is not correct.", tooMany: "Too many tries. Please wait 15 minutes.",
  notSet: "The owner has not chosen a password yet. The link for that is in the server's log.", look: "Look around the demo", noAccount: "No account needed", signOut: "Sign out",
  calendar: "Calendar", messages: "Messages", customers: "Customers", business: "Business", day: "Day", week: "Week", today: "Today", back: "Earlier", on: "Later",
  demoBar: "Demo view. Names and numbers are hidden, and nothing can be changed.", onCall: "On a call now", newBooking: "New booking", closed: "Closed",
  byPhone: { en: "By phone, in English", de: "By phone, in German", el: "By phone, in Greek" }, cancelled: "Cancelled", people: (n: number) => (n === 1 ? "1 person" : `${n} people`), table: (n: number) => `Table for ${n}`,
  noMessages: "No messages yet.", noMessagesHint: "When a caller leaves a message, it appears here.", hidden: "Only the owner can read the message.", jobKind: "Call back", noteKind: "Message", done: "Done", area: "Area",
  noCustomers: "No customers yet.", noCustomersHint: "Everyone who books by phone appears here.", name: "Name", phone: "Phone", visits: "Bookings", next: "Next", none: "None", search: "Search",
  what: "Service", who: "With", when: "When", date: "Date", time: "Time", party: "People", save: "Book", cancel: "Cancel booking", closeIt: "Close", sure: "Cancel this booking? The customer is not told automatically.",
  full: "That time is not free.", booked: "Booked.", dropped: "Cancelled.", marked: "Marked as done.", bad: "Please check the details.",
  hours: "Opening hours", services: "What callers can ask for", voice: "Voice", way: "Takes", ways: { appointments: "Appointments", tables: "Tables", classes: "Classes", callback: "Callback requests" }, address: "Address", seats: "Seats", places: "places", fromCode: "These settings live in the code, in src/businesses.ts.", minutes: "min",
  noCalendar: "This business takes callback requests, not bookings.", noCalendarHint: "See Messages.",
  choose: "Choose your password", chooseHint: "This link works once. Please use a new password, not the one for your email.", again: "Password again", keep: "Save and sign in", short: "Please use at least 10 characters.", differ: "The two passwords are not the same.",
  homeTitle: "Your phone gets answered, even with your hands full.", homeText: "Nefeli takes the calls of a small business in English, German and Greek and books straight into the calendar.", openCalendar: "Open the demo calendar", bookDemo: "Book a demo", watch: "Watch the video", filmNote: "2:28 minutes. The calls are simulated with computer voices; the app and the bookings are real. Pressing play loads YouTube.",
  facts: [["Books and cancels", "She finds a free time, books it, and cancels it if the caller asks."], ["Answers questions", "Prices, opening hours and the address, at any point in the call."], ["Takes callback requests", "She notes the problem, the area and the name when someone has to call back."], ["Invents nothing", "Plain code checks the calendar, and every sentence was written in advance."]],
  trades: "One receptionist, four professions", tradesHint: "Four invented businesses. Look at what the owner sees.", source: "Source code", fine: "Callers are always told that they are talking to an AI.",
  install: {
    button: "Download the app", title: "Get Nefelibot as an app", already: "Already installed? Look for Nefelibot among your apps.", ok: "Got it",
    ways: {
      ios: ["Tap Share in the browser. If you do not see it, tap ••• first.", "Choose “Add to Home Screen”.", "Tap “Add”."],
      android: ["Open the browser menu ⋮.", "Choose “Install app” or “Add to Home screen”.", "Confirm."],
      desktop: ["Click the install icon at the right end of the address bar.", "If it is not there, open the browser menu and look for “Install Nefelibot”."],
      mac: ["Open the File menu in Safari.", "Choose “Add to Dock”.", "Click “Add”."],
      inside: ["This page is open inside another app, which cannot install anything.", "Open its menu and choose to open the page in your browser.", "Then tap the button again."],
      other: ["This browser cannot install web apps.", "Open this page in Chrome or Edge and click the button again."],
    },
  },
};
type Words = typeof en;

const de: Words = {
  tagline: "KI-Telefonassistentin für kleine Betriebe", signIn: "Anmelden", email: "E-Mail", password: "Passwort", stay: "Angemeldet bleiben", wrong: "E-Mail oder Passwort stimmt nicht.", tooMany: "Zu viele Versuche. Bitte warten Sie 15 Minuten.",
  notSet: "Es wurde noch kein Passwort gewählt. Der Link dafür steht im Protokoll des Servers.", look: "Demo ansehen", noAccount: "Ohne Konto", signOut: "Abmelden",
  calendar: "Kalender", messages: "Nachrichten", customers: "Kunden", business: "Betrieb", day: "Tag", week: "Woche", today: "Heute", back: "Früher", on: "Später",
  demoBar: "Demo-Ansicht. Namen und Nummern sind verborgen, Änderungen sind nicht möglich.", onCall: "Telefoniert gerade", newBooking: "Neue Buchung", closed: "Geschlossen",
  byPhone: { en: "Per Telefon, auf Englisch", de: "Per Telefon, auf Deutsch", el: "Per Telefon, auf Griechisch" }, cancelled: "Storniert", people: (n) => (n === 1 ? "1 Person" : `${n} Personen`), table: (n) => `Tisch für ${n}`,
  noMessages: "Noch keine Nachrichten.", noMessagesHint: "Hinterlässt jemand eine Nachricht, erscheint sie hier.", hidden: "Nur der Betrieb kann die Nachricht lesen.", jobKind: "Rückruf", noteKind: "Nachricht", done: "Erledigt", area: "Ort",
  noCustomers: "Noch keine Kunden.", noCustomersHint: "Wer am Telefon bucht, erscheint hier.", name: "Name", phone: "Telefon", visits: "Buchungen", next: "Nächste", none: "Keine", search: "Suchen",
  what: "Leistung", who: "Bei", when: "Wann", date: "Datum", time: "Uhrzeit", party: "Personen", save: "Buchen", cancel: "Buchung stornieren", closeIt: "Schließen", sure: "Diese Buchung stornieren? Der Kunde wird nicht automatisch informiert.",
  full: "Diese Zeit ist nicht frei.", booked: "Gebucht.", dropped: "Storniert.", marked: "Als erledigt markiert.", bad: "Bitte prüfen Sie die Angaben.",
  hours: "Öffnungszeiten", services: "Wonach Anrufer fragen können", voice: "Stimme", way: "Nimmt an", ways: { appointments: "Termine", tables: "Tische", classes: "Kurse", callback: "Rückrufwünsche" }, address: "Adresse", seats: "Plätze", places: "Plätze", fromCode: "Diese Einstellungen stehen im Code, in src/businesses.ts.", minutes: "Min.",
  noCalendar: "Dieser Betrieb nimmt Rückrufwünsche an, keine Buchungen.", noCalendarHint: "Siehe Nachrichten.",
  choose: "Passwort wählen", chooseHint: "Dieser Link funktioniert einmal. Bitte ein neues Passwort nehmen, nicht das Ihrer E-Mail.", again: "Passwort wiederholen", keep: "Speichern und anmelden", short: "Bitte mindestens 10 Zeichen.", differ: "Die beiden Passwörter sind nicht gleich.",
  homeTitle: "Ihr Telefon wird beantwortet, auch wenn Sie keine Hand frei haben.", homeText: "Nefeli nimmt die Anrufe kleiner Betriebe auf Deutsch, Englisch und Griechisch an und bucht direkt in den Kalender.", openCalendar: "Demo-Kalender öffnen", bookDemo: "Demo vereinbaren", watch: "Video ansehen", filmNote: "2:28 Minuten, auf Englisch. Die Anrufe sind mit Computerstimmen nachgestellt, App und Buchungen sind echt. Beim Abspielen wird YouTube geladen.",
  facts: [["Bucht und storniert", "Sie findet eine freie Zeit, trägt sie ein und storniert auf Wunsch."], ["Beantwortet Fragen", "Preise, Öffnungszeiten und Adresse, jederzeit im Gespräch."], ["Nimmt Rückrufwünsche an", "Sie notiert Problem, Ort und Namen, wenn jemand zurückrufen soll."], ["Erfindet nichts", "Fester Code prüft den Kalender, und jeder Satz wurde vorher geschrieben."]],
  trades: "Eine Assistentin, vier Berufe", tradesHint: "Vier erfundene Betriebe. So sieht es für die Inhaber aus.", source: "Quellcode", fine: "Anrufer erfahren immer, dass sie mit einer KI sprechen.",
  install: {
    button: "App herunterladen", title: "Nefelibot als App", already: "Schon installiert? Nefelibot steht bei Ihren Apps.", ok: "Verstanden",
    ways: {
      ios: ["Tippen Sie im Browser auf „Teilen“. Falls es fehlt, zuerst auf •••.", "Wählen Sie „Zum Home-Bildschirm“.", "Tippen Sie auf „Hinzufügen“."],
      android: ["Öffnen Sie das Browser-Menü ⋮.", "Wählen Sie „App installieren“ oder „Zum Startbildschirm hinzufügen“.", "Bestätigen Sie."],
      desktop: ["Klicken Sie rechts in der Adressleiste auf das Installationssymbol.", "Falls es fehlt, suchen Sie im Browser-Menü nach „Nefelibot installieren“."],
      mac: ["Öffnen Sie in Safari das Menü „Ablage“.", "Wählen Sie „Zum Dock hinzufügen“.", "Klicken Sie auf „Hinzufügen“."],
      inside: ["Diese Seite ist in einer anderen App geöffnet, die nichts installieren kann.", "Öffnen Sie die Seite über das Menü der App in Ihrem Browser.", "Tippen Sie dann noch einmal auf den Knopf."],
      other: ["Dieser Browser kann keine Web-Apps installieren.", "Öffnen Sie diese Seite in Chrome oder Edge und klicken Sie noch einmal auf den Knopf."],
    },
  },
};

const el: Words = {
  tagline: "Τηλεφωνική βοηθός AI για μικρές επιχειρήσεις", signIn: "Σύνδεση", email: "Email", password: "Κωδικός πρόσβασης", stay: "Να παραμείνω συνδεδεμένος/η", wrong: "Το email ή ο κωδικός δεν είναι σωστά.", tooMany: "Πολλές προσπάθειες. Περιμένετε 15 λεπτά.",
  notSet: "Δεν έχει οριστεί ακόμα κωδικός. Ο σύνδεσμος γι' αυτό βρίσκεται στο αρχείο καταγραφής του διακομιστή.", look: "Δείτε το demo", noAccount: "Χωρίς λογαριασμό", signOut: "Αποσύνδεση",
  calendar: "Ημερολόγιο", messages: "Μηνύματα", customers: "Πελάτες", business: "Επιχείρηση", day: "Ημέρα", week: "Εβδομάδα", today: "Σήμερα", back: "Πριν", on: "Μετά",
  demoBar: "Προβολή demo. Ονόματα και αριθμοί είναι κρυμμένα και τίποτα δεν αλλάζει.", onCall: "Μιλάει τώρα", newBooking: "Νέα κράτηση", closed: "Κλειστά",
  byPhone: { en: "Από τηλέφωνο, στα αγγλικά", de: "Από τηλέφωνο, στα γερμανικά", el: "Από τηλέφωνο, στα ελληνικά" }, cancelled: "Ακυρώθηκε", people: (n) => (n === 1 ? "1 άτομο" : `${n} άτομα`), table: (n) => (n === 1 ? "Τραπέζι για 1 άτομο" : `Τραπέζι για ${n} άτομα`),
  noMessages: "Κανένα μήνυμα ακόμα.", noMessagesHint: "Όταν κάποιος αφήσει μήνυμα, θα εμφανιστεί εδώ.", hidden: "Το μήνυμα το διαβάζει μόνο η επιχείρηση.", jobKind: "Επανάκληση", noteKind: "Μήνυμα", done: "Έγινε", area: "Περιοχή",
  noCustomers: "Κανένας πελάτης ακόμα.", noCustomersHint: "Όποιος κλείνει από το τηλέφωνο εμφανίζεται εδώ.", name: "Όνομα", phone: "Τηλέφωνο", visits: "Κρατήσεις", next: "Επόμενη", none: "Καμία", search: "Αναζήτηση",
  what: "Υπηρεσία", who: "Με", when: "Πότε", date: "Ημερομηνία", time: "Ώρα", party: "Άτομα", save: "Κράτηση", cancel: "Ακύρωση κράτησης", closeIt: "Κλείσιμο", sure: "Να ακυρωθεί η κράτηση; Ο πελάτης δεν ειδοποιείται αυτόματα.",
  full: "Αυτή η ώρα δεν είναι ελεύθερη.", booked: "Έγινε η κράτηση.", dropped: "Ακυρώθηκε.", marked: "Σημειώθηκε ότι έγινε.", bad: "Ελέγξτε τα στοιχεία.",
  hours: "Ωράριο", services: "Τι μπορούν να ζητήσουν", voice: "Φωνή", way: "Δέχεται", ways: { appointments: "Ραντεβού", tables: "Τραπέζια", classes: "Μαθήματα", callback: "Αιτήματα επανάκλησης" }, address: "Διεύθυνση", seats: "Θέσεις", places: "θέσεις", fromCode: "Οι ρυθμίσεις βρίσκονται στον κώδικα, στο src/businesses.ts.", minutes: "λεπτά",
  noCalendar: "Αυτή η επιχείρηση δέχεται αιτήματα επανάκλησης, όχι κρατήσεις.", noCalendarHint: "Δείτε τα Μηνύματα.",
  choose: "Ορίστε κωδικό", chooseHint: "Ο σύνδεσμος λειτουργεί μία φορά. Βάλτε έναν νέο κωδικό, όχι αυτόν του email σας.", again: "Ξανά ο κωδικός", keep: "Αποθήκευση και σύνδεση", short: "Βάλτε τουλάχιστον 10 χαρακτήρες.", differ: "Οι δύο κωδικοί δεν είναι ίδιοι.",
  homeTitle: "Το τηλέφωνό σας απαντιέται, ακόμα κι όταν έχετε γεμάτα χέρια.", homeText: "Η Νεφέλη απαντά στις κλήσεις μιας μικρής επιχείρησης στα ελληνικά, αγγλικά και γερμανικά και γράφει την κράτηση κατευθείαν στο ημερολόγιο.", openCalendar: "Άνοιγμα του demo", bookDemo: "Κλείστε μια παρουσίαση", watch: "Δείτε το βίντεο", filmNote: "2:28 λεπτά, στα αγγλικά. Οι κλήσεις είναι προσομοίωση με φωνές υπολογιστή, η εφαρμογή και οι κρατήσεις είναι πραγματικές. Με την αναπαραγωγή φορτώνει το YouTube.",
  facts: [["Κλείνει και ακυρώνει", "Βρίσκει ελεύθερη ώρα, κάνει την κράτηση και την ακυρώνει αν το ζητήσουν."], ["Απαντά σε ερωτήσεις", "Τιμές, ωράριο και διεύθυνση, οποιαδήποτε στιγμή στην κλήση."], ["Κρατά αιτήματα επανάκλησης", "Σημειώνει το πρόβλημα, την περιοχή και το όνομα."], ["Δεν επινοεί τίποτα", "Ο κώδικας ελέγχει το ημερολόγιο και κάθε φράση έχει γραφτεί από πριν."]],
  trades: "Μία βοηθός, τέσσερα επαγγέλματα", tradesHint: "Τέσσερις φανταστικές επιχειρήσεις. Δείτε τι βλέπει ο ιδιοκτήτης.", source: "Πηγαίος κώδικας", fine: "Όποιος καλεί ενημερώνεται πάντα ότι μιλά με AI.",
  install: {
    button: "Λήψη εφαρμογής", title: "Το Nefelibot ως εφαρμογή", already: "Την έχετε ήδη; Βρείτε το Nefelibot στις εφαρμογές σας.", ok: "Εντάξει",
    ways: {
      ios: ["Πατήστε «Κοινή χρήση» στον browser. Αν δεν φαίνεται, πατήστε πρώτα •••.", "Επιλέξτε «Προσθήκη στην οθόνη Αφετηρίας».", "Πατήστε «Προσθήκη»."],
      android: ["Ανοίξτε το μενού ⋮ του browser.", "Επιλέξτε «Εγκατάσταση εφαρμογής» ή «Προσθήκη στην αρχική οθόνη».", "Επιβεβαιώστε."],
      desktop: ["Πατήστε το εικονίδιο εγκατάστασης δεξιά στη γραμμή διευθύνσεων.", "Αν δεν υπάρχει, ανοίξτε το μενού του browser και βρείτε την εγκατάσταση του Nefelibot."],
      mac: ["Ανοίξτε το μενού «Αρχείο» στο Safari.", "Επιλέξτε «Προσθήκη στο Dock».", "Πατήστε «Προσθήκη»."],
      inside: ["Η σελίδα άνοιξε μέσα σε άλλη εφαρμογή, που δεν μπορεί να κάνει εγκατάσταση.", "Από το μενού της, ανοίξτε τη σελίδα στον browser σας.", "Μετά πατήστε ξανά το κουμπί."],
      other: ["Αυτός ο browser δεν εγκαθιστά εφαρμογές ιστού.", "Ανοίξτε αυτή τη σελίδα σε Chrome ή Edge και πατήστε ξανά το κουμπί."],
    },
  },
};

export const WORDS: Record<Lang, Words> = { en, de, el };
