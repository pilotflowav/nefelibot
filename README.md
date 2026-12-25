<img src="public/logo.svg" alt="Nefelibot" width="420">

# Nefelibot

**An AI receptionist that answers the phone for any small business, in English, German and Greek.**

A barber cannot pick up the phone while cutting hair. Nefelibot does: it takes the call, finds a free time in the calendar, books it and prepares a confirmation text. The same program works for a restaurant, a yoga studio or a plumber.

Built for the Twilio Voice AI Hackathon by [Pilot Flow](https://pilotflow.gr).

![How it works](docs/architecture.png)

## The idea: the model never speaks

Many voice agents let a language model run the conversation. It can then promise a time that does not exist. Nefelibot splits the work into three steps:

1. **Understand** (`src/understand.ts`): turns the caller's words into facts such as `{ item: "cut", date: "2026-12-29", part: "afternoon" }`. Rules for the three languages do this in milliseconds. If they find nothing, a language model may be asked, and every field it returns is checked.
2. **Decide** (`src/dialogue.ts`, `src/calendar.ts`): plain code looks in the calendar and chooses the next step.
3. **Speak** (`src/lines.ts`): every sentence was written in advance, in each language. Only names, dates and prices are filled in.

So it cannot invent a free time, a price or a promise. It also works without any language model.

## What callers can do
- Book, cancel, join a waiting list, leave a message
- Ask about prices, opening hours and the address at any moment, without losing the booking
- Interrupt, correct themselves ("no, rather at nine") and change language in the middle of a call
- Press 1 for English, 2 for German, 3 for Greek

There are two voices, Nefeli (female) and Vassily (male). Text messages are sent in the language of the call.

## What the owner sees
![The calendar with a booking made by phone](docs/app.png)

A calendar by day or week, messages, customers and business details, in English, German and Greek. A booking made by phone appears while the caller is still talking. Owners can also add and cancel bookings themselves.

With `DEMO=1` everyone can look around without an account. Names and numbers are then hidden and nothing can be changed.

It is also an app for phones and computers: the download button on the home and sign-in pages installs it from the browser. The device keeps only the logo, the fonts and an offline page (`public/sw.js`), never bookings, names or numbers.

## How it uses Twilio
- **ConversationRelay** listens and speaks. `src/call.ts` receives `setup`, `prompt` and `dtmf` messages and answers with `text`, `language` and `end`.
- **`applicationReconnect`**: the whole conversation is one small object, saved after every turn. If the connection drops, the call goes on where it stopped.
- **Programmable Voice** for the number, with a signature check on every webhook.
- **Programmable Messaging** for confirmations, reminders and waiting-list texts.

## Try it without a phone

```
npm install
npm run talk -- en nikos-barber
npm run talk -- de lemoni-taverna
npm run talk -- el petros-plumbing
```

This uses a small built-in database. `npm run dev` starts the web page at http://localhost:3000, and `npm test` runs all tests, including whole calls through the server.

## Run it with a phone number
1. Import this repository in Vercel and add a Postgres database, for example Neon. This sets `DATABASE_URL`.
2. Set the variables below and deploy.
3. In Twilio, open your number and set "A call comes in" to `https://YOUR-APP/twilio/voice` (webhook, HTTP POST).
4. Call it. The bookings appear in the calendar at `/app`.

| Variable | Meaning |
|---|---|
| `DATABASE_URL` | Postgres database |
| `TWILIO_AUTH_TOKEN` | Checks that calls come from Twilio. Without it, no call is accepted. |
| `TWILIO_ACCOUNT_SID`, `TWILIO_FROM` | For text messages. Without them, no texts are sent or promised. |
| `NUMBERS` | Which number belongs to which business: `+15551234567=nikos-barber,+4930123456=lemoni-taverna` |
| `DEFAULT_BUSINESS`, `DEFAULT_LANGUAGE` | Used when a number is not listed; `en`, `de` or `el` |
| `DEMO` | `DEMO=1` lets callers press 4 to 7 to try the other professions, and lets visitors look around the app |
| `OWNER_EMAIL` | The owner's email for signing in. The password is chosen in the browser, see below. |
| `CRON_SECRET` | For the daily reminders |
| `LLM_API_KEY` | Optional helper for understanding (Groq, or any OpenAI-compatible service with `LLM_BASE_URL` and `LLM_MODEL`) |

## The owner's password
Open `/login` once. The server writes a one-time link to its log (in Vercel: Logs). Open the link and choose a password. The database keeps only a scrypt hash of it. To start again, delete the row in the table `nb_owner`; this also signs everyone out.

## Add a profession
A business is one object in `src/businesses.ts`: its name, hours, what callers can ask for, and one of four ways of working: `appointments`, `tables`, `classes` or `callback`. No other code changes.

## Limits
- Vassily's Greek voice comes from ElevenLabs through Twilio, because Twilio has no male Greek voice of its own.
- Text messages need a Twilio number that can send them to the caller's country.

## License of the font
The web pages use Inter (SIL Open Font License, `public/inter-license.txt`).

## License
[GNU AGPL-3.0](LICENSE)
