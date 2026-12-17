const CLIENT_ID = "52551401453-eh8p14bfb4h33rjc9h12elf4uvrhdkg7.apps.googleusercontent.com";

// Checks the Google ID token and returns the signed-in user's id (or null).
async function userFromRequest(request) {
  const auth = request.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return null;
  const r = await fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(token));
  if (!r.ok) return null;
  const info = await r.json();
  if (info.aud !== CLIENT_ID) return null;
  if (Number(info.exp) * 1000 < Date.now()) return null;
  return info.sub;
}

async function ensureTable(db) {
  await db
    .prepare("CREATE TABLE IF NOT EXISTS sync (user_id TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at INTEGER NOT NULL)")
    .run();
}

export async function onRequestGet({ request, env }) {
  try {
    const uid = await userFromRequest(request);
    if (!uid) return Response.json({ error: "Please sign in again." }, { status: 401 });
    await ensureTable(env.DB);
    const row = await env.DB.prepare("SELECT data, updated_at FROM sync WHERE user_id = ?").bind(uid).first();
    return Response.json({ data: row ? JSON.parse(row.data) : null, updatedAt: row ? row.updated_at : 0 });
  } catch (e) {
    return Response.json({ error: "Sync error: " + (e && e.message ? e.message : String(e)) }, { status: 500 });
  }
}

export async function onRequestPut({ request, env }) {
  try {
    const uid = await userFromRequest(request);
    if (!uid) return Response.json({ error: "Please sign in again." }, { status: 401 });
    const body = await request.json();
    const data = JSON.stringify(body.data || {}).slice(0, 200000);
    await ensureTable(env.DB);
    const now = Date.now();
    await env.DB
      .prepare(
        "INSERT INTO sync (user_id, data, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at"
      )
      .bind(uid, data, now)
      .run();
    return Response.json({ ok: true, updatedAt: now });
  } catch (e) {
    return Response.json({ error: "Sync error: " + (e && e.message ? e.message : String(e)) }, { status: 500 });
  }
}
