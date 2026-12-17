// Looks up the signed-in user from the session token (valid 30 days).
async function userFromSession(request, env) {
  const auth = request.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return null;
  await env.DB
    .prepare("CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires INTEGER NOT NULL)")
    .run();
  const row = await env.DB.prepare("SELECT user_id, expires FROM sessions WHERE token = ?").bind(token).first();
  if (!row || row.expires < Date.now()) return null;
  return row.user_id;
}

async function ensureTable(db) {
  await db
    .prepare("CREATE TABLE IF NOT EXISTS sync (user_id TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at INTEGER NOT NULL)")
    .run();
}

export async function onRequestGet({ request, env }) {
  try {
    const uid = await userFromSession(request, env);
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
    const uid = await userFromSession(request, env);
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

// Deletes everything synced for this account and ends all its sessions.
export async function onRequestDelete({ request, env }) {
  try {
    const uid = await userFromSession(request, env);
    if (!uid) return Response.json({ error: "Please sign in again." }, { status: 401 });
    await ensureTable(env.DB);
    await env.DB.prepare("DELETE FROM sync WHERE user_id = ?").bind(uid).run();
    await env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(uid).run();
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: "Delete error: " + (e && e.message ? e.message : String(e)) }, { status: 500 });
  }
}
