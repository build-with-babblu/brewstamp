import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { hasDatabase, store } from "../../../lib/store";

export const dynamic = "force-dynamic";
const id = () => randomBytes(18).toString("hex");
const reply = (data, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
const clean = (v, max) => typeof v === "string" ? v.trim().slice(0, max) : "";
const colors = ["#285b4c", "#8b452f", "#435b85", "#704c76", "#263c3a"];
const isAdmin = req => Boolean(process.env.BREWSTAMP_ADMIN_KEY) && req.headers.get("x-admin-key") === process.env.BREWSTAMP_ADMIN_KEY;
const settings = b => ({
  name: clean(b.name, 70), reward: clean(b.reward, 90),
  goal: Math.min(20, Math.max(2, Math.round(Number(b.goal) || 8))),
  color: colors.includes(b.color) ? b.color : colors[0],
  logo: typeof b.logo === "string" && b.logo.length < 350000 && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(b.logo) ? b.logo : "",
});
const publicProgram = p => ({ id: p.id, name: p.name, reward: p.reward, goal: p.goal, color: p.color, logo: p.logo || "" });

export async function GET(req) {
  const url = new URL(req.url);
  if (url.searchParams.has("status")) return reply({ connected: hasDatabase(), adminConfigured: Boolean(process.env.BREWSTAMP_ADMIN_KEY) });
  if (!hasDatabase()) return reply({ error: "Database is not connected." }, 503);
  try {
    const sql = await store();
    if (url.searchParams.has("admin")) {
      if (!isAdmin(req)) return reply({ error: "Admin key is missing or incorrect." }, 401);
      const cafes = await sql`SELECT c.id,c.name,c.created_at,c.owner_key,
        (SELECT count(*)::int FROM brew_programs p WHERE p.cafe_id=c.id) AS offer_count
        FROM brew_cafes c ORDER BY c.created_at DESC`;
      return reply({ cafes });
    }
    const key = req.headers.get("x-owner-key");
    if (key) {
      const [cafe] = await sql`SELECT id,name FROM brew_cafes WHERE owner_key=${key}`;
      if (!cafe) return reply({ error: "Café workspace not found." }, 404);
      const programs = await sql`SELECT * FROM brew_programs WHERE cafe_id=${cafe.id} ORDER BY created_at ASC`;
      const selectedId = url.searchParams.get("offer");
      const p = programs.find(x => x.id === selectedId) || programs[0] || null;
      if (!p) return reply({ cafe, programs: [], program: null, cards: [], events: [] });
      const cards = await sql`SELECT * FROM brew_cards WHERE program_id=${p.id} ORDER BY created_at DESC`;
      const events = await sql`SELECT e.*,c.customer FROM brew_events e JOIN brew_cards c ON c.id=e.card_id WHERE e.program_id=${p.id} ORDER BY e.created_at DESC LIMIT 30`;
      return reply({ cafe, programs: programs.map(publicProgram), program: publicProgram(p), cards, events });
    }
    const programId = url.searchParams.get("program"), cardId = url.searchParams.get("card");
    if (cardId) {
      const [c] = await sql`SELECT * FROM brew_cards WHERE id=${cardId} AND archived_at IS NULL`;
      if (!c) return reply({ error: "Card not found." }, 404);
      const [p] = await sql`SELECT * FROM brew_programs WHERE id=${c.program_id}`;
      const [cafe] = await sql`SELECT name FROM brew_cafes WHERE id=${p.cafe_id}`;
      return reply({ cafeName: cafe?.name || p.name, program: publicProgram(p), card: { id: c.id, customer: c.customer, stamps: c.stamps, rewards: c.rewards, member_label: c.member_label } });
    }
    const [p] = await sql`SELECT * FROM brew_programs WHERE id=${programId || ""}`;
    if (!p) return reply({ error: "Loyalty offer not found." }, 404);
    const [cafe] = await sql`SELECT name FROM brew_cafes WHERE id=${p.cafe_id}`;
    return reply({ cafeName: cafe?.name || p.name, program: publicProgram(p) });
  } catch { return reply({ error: "Could not load the workspace. Check the database connection." }, 500); }
}

export async function POST(req) {
  if (!hasDatabase()) return reply({ error: "Database is not connected." }, 503);
  try {
    const b = await req.json(), sql = await store();
    if (b.action === "create-cafe") {
      if (!isAdmin(req)) return reply({ error: "Admin key is missing or incorrect." }, 401);
      const name = clean(b.name, 70);
      if (!name) return reply({ error: "Enter the café name." }, 400);
      const cafeId = id(), ownerKey = id();
      await sql`INSERT INTO brew_cafes (id,owner_key,name) VALUES (${cafeId},${ownerKey},${name})`;
      return reply({ cafe: { id: cafeId, name, owner_key: ownerKey }, offer_count: 0 }, 201);
    }
    if (b.action === "join") {
      const customer = clean(b.customer, 60).replace(/\s+/g," "), programId = clean(b.programId, 80);
      if (!customer) return reply({ error: "Enter your name." }, 400);
      const [p] = await sql`SELECT id FROM brew_programs WHERE id=${programId}`;
      if (!p) return reply({ error: "Offer not found." }, 404);
      const requestId = clean(b.requestId, 80) || id();
      const [prior] = await sql`SELECT id FROM brew_cards WHERE join_request_id=${requestId} AND program_id=${programId}`;
      if (prior) return reply({ cardId: prior.id });
      const memberLabel = clean(b.memberLabel, 40);
      const [same] = await sql`SELECT id FROM brew_cards WHERE program_id=${programId} AND LOWER(TRIM(customer))=LOWER(${customer}) AND archived_at IS NULL LIMIT 1`;
      if (same && (!b.confirmDifferentPerson || !memberLabel)) return reply({ error: "This name already exists. Open the existing card or enter a distinguishing label for a different person.", duplicate: true }, 409);
      if (same) {
        const [labelMatch] = await sql`SELECT id FROM brew_cards WHERE program_id=${programId} AND LOWER(TRIM(customer))=LOWER(${customer}) AND LOWER(member_label)=LOWER(${memberLabel}) AND archived_at IS NULL LIMIT 1`;
        if (labelMatch) return reply({ error: "This name and label already exist. Open the existing card.", duplicate: true }, 409);
      }
      const cardId = id(), eventId = id();
      const [created] = await sql`WITH added AS (INSERT INTO brew_cards (id,program_id,customer,join_request_id,member_label) VALUES (${cardId},${programId},${customer},${requestId},${memberLabel}) ON CONFLICT (join_request_id) DO NOTHING RETURNING id), logged AS (INSERT INTO brew_events (id,program_id,card_id,kind) SELECT ${eventId},${programId},id,'joined' FROM added RETURNING card_id) SELECT card_id FROM logged`;
      if (created) return reply({ cardId: created.card_id });
      const [repeated] = await sql`SELECT id FROM brew_cards WHERE join_request_id=${requestId} AND program_id=${programId}`;
      if (repeated) return reply({ cardId: repeated.id });
      return reply({ error: "Please try again." }, 409);
    }
    if (b.action === "find-card") {
      const programId = clean(b.programId, 80), code = clean(b.code, 12).toLowerCase();
      if (!/^[a-f0-9]{12}$/.test(code)) return reply({ error: "Enter the 12-character member code." }, 400);
      const matches = await sql`SELECT id FROM brew_cards WHERE program_id=${programId} AND LEFT(id,12)=${code} AND archived_at IS NULL LIMIT 2`;
      if (matches.length !== 1) return reply({ error: "Card not found. Check the member code." }, 404);
      return reply({ cardId: matches[0].id });
    }
    const key = req.headers.get("x-owner-key") || "";
    const [cafe] = await sql`SELECT * FROM brew_cafes WHERE owner_key=${key}`;
    if (!cafe) return reply({ error: "Café workspace not found." }, 404);
    if (b.action === "create-offer") {
      const s = settings(b);
      if (!s.name || !s.reward) return reply({ error: "Enter an offer name and reward." }, 400);
      const countRows = await sql`SELECT count(*)::int AS count FROM brew_programs WHERE cafe_id=${cafe.id}`;
      if (countRows[0].count >= 3) return reply({ error: "This café already has 3 offers. Edit one to change its details." }, 409);
      const programId = id();
      await sql`INSERT INTO brew_programs (id,cafe_id,name,reward,goal,color,logo) VALUES (${programId},${cafe.id},${s.name},${s.reward},${s.goal},${s.color},${s.logo})`;
      return reply({ programId }, 201);
    }
    const programId = clean(b.programId, 80);
    const [p] = await sql`SELECT * FROM brew_programs WHERE id=${programId} AND cafe_id=${cafe.id}`;
    if (!p) return reply({ error: "Offer not found in this café workspace." }, 404);
    if (b.action === "update") {
      const s = settings(b);
      if (!s.name || !s.reward) return reply({ error: "Enter an offer name and reward." }, 400);
      await sql`UPDATE brew_programs SET name=${s.name},reward=${s.reward},goal=${s.goal},color=${s.color},logo=${s.logo} WHERE id=${p.id} AND cafe_id=${cafe.id}`;
      return reply({ ok: true });
    }
    if (b.action === "update-cafe") {
      const name = clean(b.name, 70);
      if (!name) return reply({ error: "Enter the café name." }, 400);
      await sql`UPDATE brew_cafes SET name=${name} WHERE id=${cafe.id}`;
      return reply({ ok: true });
    }
    if (b.action === "label-card") {
      const cardId=clean(b.cardId,80), label=clean(b.memberLabel,40);
      const rows=await sql`UPDATE brew_cards SET member_label=${label} WHERE id=${cardId} AND program_id=${p.id} RETURNING id`;
      if (!rows.length) return reply({error:"Customer card unavailable."},400);
      return reply({ok:true});
    }
    if (b.action === "archive" || b.action === "restore") {
      const cardId = clean(b.cardId, 80);
      const rows = b.action === "archive" ? await sql`UPDATE brew_cards SET archived_at=now() WHERE id=${cardId} AND program_id=${p.id} AND archived_at IS NULL RETURNING id` : await sql`UPDATE brew_cards SET archived_at=NULL WHERE id=${cardId} AND program_id=${p.id} AND archived_at IS NOT NULL RETURNING id`;
      if (!rows.length) return reply({ error: "Customer card unavailable." }, 400);
      return reply({ ok: true });
    }
    if (b.action === "remove-stamp") {
      const cardId = clean(b.cardId, 80), eventId = id();
      const rows = await sql`WITH changed AS (UPDATE brew_cards SET stamps=stamps-1 WHERE id=${cardId} AND program_id=${p.id} AND archived_at IS NULL AND stamps>0 RETURNING id) INSERT INTO brew_events (id,program_id,card_id,kind) SELECT ${eventId},${p.id},id,'removed' FROM changed RETURNING id`;
      if (!rows.length) return reply({ error: "No stamp to remove." }, 400);
      return reply({ ok: true });
    }
    if (b.action === "stamp" || b.action === "redeem") {
      const cardId = clean(b.cardId, 80), eventId = id();
      if (b.action === "stamp") {
        const result = await sql`WITH changed AS (UPDATE brew_cards SET stamps=stamps+1 WHERE id=${cardId} AND program_id=${p.id} AND archived_at IS NULL AND stamps < ${p.goal} RETURNING id) INSERT INTO brew_events (id,program_id,card_id,kind) SELECT ${eventId},${p.id},id,'stamp' FROM changed RETURNING id`;
        if (!result.length) return reply({ error: "Card is full or unavailable." }, 400);
      } else {
        const result = await sql`WITH changed AS (UPDATE brew_cards SET stamps=stamps-${p.goal},rewards=rewards+1 WHERE id=${cardId} AND program_id=${p.id} AND archived_at IS NULL AND stamps >= ${p.goal} RETURNING id) INSERT INTO brew_events (id,program_id,card_id,kind) SELECT ${eventId},${p.id},id,'redeemed' FROM changed RETURNING id`;
        if (!result.length) return reply({ error: "Reward is not ready." }, 400);
      }
      return reply({ ok: true });
    }
    return reply({ error: "Unknown action." }, 400);
  } catch { return reply({ error: "Could not save changes. Check the database connection." }, 500); }
}
