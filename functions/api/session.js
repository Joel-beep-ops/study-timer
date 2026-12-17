const CLIENT_ID = "52551401453-eh8p14bfb4h33rjc9h12elf4uvrhdkg7.apps.googleusercontent.com";
const DAY = 24 * 60 * 60 * 1000;

async function ensureTable(db) {
  await db
    .prepare("CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires INTEGER NOT NULL)")
    .run();
}

// Exchanges a Google sign-in for a session that lasts 30 days.
export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const r = await fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(body.credential || ""));
    if (!r.ok) return Response.json({ error: "Sign-in failed." }, { status: 401 });
    const info = await r.json();
    if (info.aud !== CLIENT_ID || Number(info.exp) * 1000 < Date.now()) {
      return Response.json({ error: "Sign-in failed." }, { status: 401 });
    }
    await ensureTable(env.DB);
    const session = crypto.randomUUID() + crypto.randomUUID().replace(/-/g, "");
    const expires = Date.now() + 30 * DAY;
    await env.DB
      .prepare("INSERT INTO sessions (token, user_id, expires) VALUES (?, ?, ?)")
      .bind(session, info.sub, expires)
      .run();
    return Response.json({ session, name: info.name || info.email, email: info.email, expires });
  } catch (e) {
    return Response.json({ error: "Sign-in error: " + (e && e.message ? e.message : String(e)) }, { status: 500 });
  }
}

// Signs out: removes the session.
export async function onRequestDelete({ request, env }) {
  try {
    const auth = request.headers.get("authorization") || "";
    const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
    if (token) {
      await ensureTable(env.DB);
      await env.DB.prepare("DELETE FROM sessions WHERE token = ?").bind(token).run();
    }
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ ok: false }, { status: 500 });
  }
}
