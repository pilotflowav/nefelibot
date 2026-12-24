/** Everything that is saved. Uses Postgres when DATABASE_URL is set, otherwise a small built-in database. */
import type { Lang } from "./businesses.js";

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
export type Query = (text: string, values?: unknown[]) => Promise<Row[]>;
export type Db = { query: Query; atomic<T>(work: (q: Query) => Promise<T>): Promise<T> };

export type NewBooking = { business: string; resource: string; item: string; size: number; capacity: number; start: Date; end: Date; name: string; phone: string; lang: Lang };
export type Booking = { id: number; resource: string; item: string; size: number; start: Date; end: Date; name: string; phone: string; lang: Lang };

const TABLES = `
create table if not exists nb_bookings (
  id serial primary key, business text not null, resource text not null, item text not null, size int not null default 1,
  starts timestamptz not null, ends timestamptz not null, name text not null, phone text not null default '', lang text not null default 'en',
  state text not null default 'booked', reminded boolean not null default false, made timestamptz not null default now()
);
create index if not exists nb_bookings_time on nb_bookings (business, starts);
create table if not exists nb_notes (id serial primary key, business text not null, kind text not null, body text not null, area text, name text, phone text, made timestamptz not null default now());
alter table nb_notes add column if not exists done boolean not null default false;
create table if not exists nb_tries (who text not null, at timestamptz not null default now());
create table if not exists nb_owner (id int primary key default 1 check (id = 1), secret text not null, made timestamptz not null default now());
create table if not exists nb_waiting (id serial primary key, business text not null, item text not null, day text not null, name text, phone text not null, lang text not null, made timestamptz not null default now());
create table if not exists nb_calls (session text primary key, call text not null, state jsonb not null, seen timestamptz not null default now());
create table if not exists nb_texts (id serial primary key, phone text not null, body text not null, state text not null default 'waiting', made timestamptz not null default now());
`;

let opened: Promise<Db> | null = null;
export const database = (env: NodeJS.ProcessEnv = process.env) => (opened ??= open(env).catch((e) => { opened = null; throw e; }));

async function open(env: NodeJS.ProcessEnv): Promise<Db> {
  const url = env.DATABASE_URL ?? env.POSTGRES_URL;
  let db: Db;
  if (url) {
    const { default: pg } = await import("pg");
    const pool = new pg.Pool({ connectionString: url, max: 3 });
    db = {
      query: async (t, v) => (await pool.query(t, v)).rows,
      async atomic(work) {
        const c = await pool.connect();
        try {
          await c.query("begin");
          const out = await work(async (t, v) => (await c.query(t, v)).rows);
          await c.query("commit");
          return out;
        } catch (e) {
          await c.query("rollback");
          throw e;
        } finally {
          c.release();
        }
      },
    };
  } else {
    const { PGlite } = await import("@electric-sql/pglite");
    const lite = new PGlite(env.LOCAL_DATA || undefined);
    db = { query: async (t, v) => (await lite.query<Row>(t, v)).rows, atomic: (work) => lite.transaction((tx) => work(async (t, v) => (await tx.query<Row>(t, v)).rows)) as never };
  }
  for (const s of TABLES.split(";").map((x) => x.trim()).filter(Boolean)) await db.query(s);
  return db;
}

const booking = (r: Row): Booking => ({ id: r.id, resource: r.resource, item: r.item, size: r.size, start: new Date(r.starts), end: new Date(r.ends), name: r.name, phone: r.phone, lang: r.lang });

export class Store {
  constructor(private db: Db) {}

  async between(business: string, from: Date, to: Date) {
    return (await this.db.query("select * from nb_bookings where business = $1 and state = 'booked' and starts < $3 and ends > $2 order by starts", [business, from, to])).map(booking);
  }

  /** Checks the capacity and books in one step, so two callers cannot get the same place. */
  book(b: NewBooking): Promise<number | null> {
    return this.db.atomic(async (q) => {
      await q("select pg_advisory_xact_lock(hashtext($1))", [`${b.business}/${b.resource}`]);
      const [r] = await q("select coalesce(sum(size), 0)::int as used from nb_bookings where business = $1 and resource = $2 and state = 'booked' and starts < $4 and ends > $3", [b.business, b.resource, b.start, b.end]);
      if (r.used + b.size > b.capacity) return null;
      const [n] = await q("insert into nb_bookings (business, resource, item, size, starts, ends, name, phone, lang) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id", [b.business, b.resource, b.item, b.size, b.start, b.end, b.name, b.phone, b.lang]);
      return n.id as number;
    });
  }

  async ofCaller(business: string, phone: string) {
    if (!phone) return [];
    return (await this.db.query("select * from nb_bookings where business = $1 and phone = $2 and state = 'booked' and starts > now() order by starts limit 5", [business, phone])).map(booking);
  }

  /** Only the phone number that booked can cancel. */
  async cancel(id: number, phone: string) {
    const [r] = await this.db.query("update nb_bookings set state = 'cancelled' where id = $1 and phone = $2 and phone <> '' and state = 'booked' returning *", [id, phone]);
    return r ? booking(r) : null;
  }

  async nameOf(phone: string, business: string): Promise<string | undefined> {
    if (!phone) return undefined;
    const [r] = await this.db.query("select name from nb_bookings where phone = $1 and business = $2 order by made desc limit 1", [phone, business]);
    return r?.name;
  }

  async note(n: { business: string; kind: string; body: string; area?: string; name?: string; phone: string }) {
    await this.db.query("insert into nb_notes (business, kind, body, area, name, phone) values ($1,$2,$3,$4,$5,$6)", [n.business, n.kind, n.body.slice(0, 1000), n.area ?? null, n.name ?? null, n.phone]);
  }

  async wait(w: { business: string; item: string; day: string; name?: string; phone: string; lang: Lang }) {
    await this.db.query("insert into nb_waiting (business, item, day, name, phone, lang) values ($1,$2,$3,$4,$5,$6)", [w.business, w.item, w.day, w.name ?? null, w.phone, w.lang]);
  }
  async nextWaiting(business: string, item: string, day: string): Promise<{ phone: string; lang: Lang } | undefined> {
    const [r] = await this.db.query("delete from nb_waiting where id = (select id from nb_waiting where business = $1 and item = $2 and day = $3 order by made limit 1) returning phone, lang", [business, item, day]);
    return r as { phone: string; lang: Lang } | undefined;
  }

  async dueReminders() {
    return (await this.db.query("update nb_bookings set reminded = true where state = 'booked' and not reminded and phone <> '' and starts between now() + interval '6 hours' and now() + interval '36 hours' returning *")).map((r) => ({ ...booking(r), business: r.business as string }));
  }

  async text(phone: string, body: string) {
    const [r] = await this.db.query("insert into nb_texts (phone, body) values ($1,$2) returning id", [phone, body]);
    return r.id as number;
  }
  async textState(id: number, state: string) {
    await this.db.query("update nb_texts set state = $2 where id = $1", [id, state]);
  }

  async keepCall(session: string, call: string, state: unknown) {
    await this.db.query("insert into nb_calls (session, call, state) values ($1,$2,$3) on conflict (session) do update set state = excluded.state, seen = now()", [session, call, JSON.stringify(state)]);
  }
  async findCall<T>(session: string, call: string): Promise<T | null> {
    const [r] = await this.db.query("select state from nb_calls where session = $1 and call = $2 and seen > now() - interval '1 hour'", [session, call]);
    return (r?.state as T) ?? null;
  }
  async forgetCalls() {
    await this.db.query("delete from nb_calls where seen < now() - interval '1 day'");
  }

  /** Bookings of a period for the web calendar. A cancelled one stays visible for ten minutes. */
  async agenda(business: string, from: Date, to: Date) {
    const rows = await this.db.query("select *, made > now() - interval '10 minutes' as fresh from nb_bookings where business = $1 and starts >= $2 and starts < $3 and (state = 'booked' or made > now() - interval '1 hour') order by starts, id", [business, from, to]);
    return rows.map((r) => ({ ...booking(r), gone: r.state !== "booked", fresh: r.fresh as boolean }));
  }
  /** The day of the newest upcoming booking, so that the demo opens where something happens. */
  async newest(business: string): Promise<Date | null> {
    const [r] = await this.db.query("select starts from nb_bookings where business = $1 and starts > now() and made > now() - interval '1 day' order by made desc limit 1", [business]);
    return r ? new Date(r.starts) : null;
  }
  async notes(business: string): Promise<{ id: number; kind: string; body: string; area?: string; name?: string; phone: string; made: Date; done: boolean }[]> {
    return (await this.db.query("select * from nb_notes where business = $1 order by done, made desc limit 50", [business])) as never;
  }
  async customers(business: string): Promise<{ name: string; phone: string; visits: number; next: Date | null }[]> {
    return (await this.db.query("select (array_agg(name order by made desc))[1] as name, phone, count(*)::int as visits, min(starts) filter (where starts > now() and state = 'booked') as next from nb_bookings where business = $1 and phone <> '' group by phone order by max(made) desc limit 100", [business])) as never;
  }
  async counts(business: string): Promise<{ notes: number; calls: number }> {
    const [r] = await this.db.query("select (select count(*)::int from nb_notes where business = $1 and not done) as notes, (select count(*)::int from nb_calls where state->>'business' = $1 and state->>'over' = 'false' and seen > now() - interval '40 seconds') as calls", [business]);
    return r as { notes: number; calls: number };
  }
  async finish(business: string, id: number) {
    await this.db.query("update nb_notes set done = true where business = $1 and id = $2", [business, id]);
  }
  /** For the signed-in owner. Callers use cancel(), which checks their number. */
  async drop(business: string, id: number) {
    await this.db.query("update nb_bookings set state = 'cancelled' where business = $1 and id = $2", [business, id]);
  }
  /** Counts a wrong password. Returns false after ten in 15 minutes. */
  async ownerSecret(): Promise<string | null> {
    const [r] = await this.db.query("select secret from nb_owner");
    return r?.secret ?? null;
  }
  /** Works once: the first password stays until the row is deleted. */
  async keepOwnerSecret(secret: string) {
    return (await this.db.query("insert into nb_owner (secret) values ($1) on conflict do nothing returning id", [secret])).length > 0;
  }
  async mayTry(who: string) {
    await this.db.query("delete from nb_tries where at < now() - interval '15 minutes'");
    const [r] = await this.db.query("select count(*)::int as n from nb_tries where who = $1", [who]);
    return r.n < 10;
  }
  async wrongTry(who: string) {
    await this.db.query("insert into nb_tries (who) values ($1)", [who]);
  }
}
