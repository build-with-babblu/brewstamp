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
  await sql`CREATE TABLE IF NOT EXISTS brew_cafes (
    id text PRIMARY KEY, owner_key text UNIQUE NOT NULL,
    name text NOT NULL, created_at timestamptz DEFAULT now()
  )`;
  // Upgrade the original one-program-per-café schema without losing live data.
  await sql`INSERT INTO brew_cafes (id, owner_key, name, created_at)
    SELECT id, owner_key, name, created_at FROM brew_programs WHERE owner_key IS NOT NULL
    ON CONFLICT (id) DO NOTHING`;
  await sql`ALTER TABLE brew_programs ADD COLUMN IF NOT EXISTS cafe_id text`;
  await sql`UPDATE brew_programs SET cafe_id=id WHERE cafe_id IS NULL`;
  await sql`ALTER TABLE brew_programs ALTER COLUMN owner_key DROP NOT NULL`;
  await sql`CREATE INDEX IF NOT EXISTS brew_programs_cafe_idx ON brew_programs(cafe_id)`;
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
