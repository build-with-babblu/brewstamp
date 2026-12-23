import { neon } from "@neondatabase/serverless";

export const hasDatabase = () => Boolean(process.env.DATABASE_URL);

export async function store() {
  if (!hasDatabase()) throw new Error("Database is not connected.");
  const sql = neon(process.env.DATABASE_URL);
  await sql`CREATE TABLE IF NOT EXISTS brew_programs (
    id text PRIMARY KEY, owner_key text UNIQUE NOT NULL,
    name text NOT NULL, reward text NOT NULL, goal integer NOT NULL,
    color text NOT NULL, created_at timestamptz DEFAULT now()
  )`;
  await sql`CREATE TABLE IF NOT EXISTS brew_cards (
    id text PRIMARY KEY, program_id text NOT NULL REFERENCES brew_programs(id),
    customer text NOT NULL, stamps integer NOT NULL DEFAULT 0,
    rewards integer NOT NULL DEFAULT 0, created_at timestamptz DEFAULT now()
  )`;
  await sql`ALTER TABLE brew_programs ADD COLUMN IF NOT EXISTS logo text NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE brew_cards ADD COLUMN IF NOT EXISTS archived_at timestamptz`;
  await sql`ALTER TABLE brew_cards ADD COLUMN IF NOT EXISTS join_request_id text`;
  await sql`ALTER TABLE brew_cards ADD COLUMN IF NOT EXISTS member_label text NOT NULL DEFAULT ''`;
  await sql`CREATE UNIQUE INDEX IF NOT EXISTS brew_cards_join_request_idx ON brew_cards(join_request_id)`;
  await sql`CREATE TABLE IF NOT EXISTS brew_events (
    id text PRIMARY KEY, program_id text NOT NULL REFERENCES brew_programs(id),
    card_id text NOT NULL REFERENCES brew_cards(id), kind text NOT NULL,
    created_at timestamptz DEFAULT now()
  )`;
  return sql;
}
