import { useState } from "react";

const KEY = "focuzzz-tutor-usage";
const HKEY = "focuzzz-tutor-history";
const today = () => new Date().toDateString();

function readUsage() {
  try {
    const u = JSON.parse(localStorage.getItem(KEY));
    if (u && u.day === today()) return u;
  } catch {}
  return { day: today(), count: 0 };
}
function bumpUsage() {
  const u = { day: today(), count: readUsage().count + 1 };
  try { localStorage.setItem(KEY, JSON.stringify(u)); } catch {}
  return u;
}
function readHistory() {
  try {
    const h = JSON.parse(localStorage.getItem(HKEY));
    return Array.isArray(h) ? h : [];
  } catch { return []; }
}
function saveQuestion(q) {
  try { localStorage.setItem(HKEY, JSON.stringify([...readHistory(), q].slice(-30))); } catch {}
}
function readImage(file) {
  return new Promise((resolve, reject) => {
    if (file.size > 1.5 * 1024 * 1024) return reject(new Error("Pick a photo under 1.5 MB."));
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result);
    fr.onerror = () => reject(new Error("Could not read that photo."));
    fr.readAsDataURL(file);
  });
}

export default function Tutor({ open, onClose, limit, context, page }) {
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [usage, setUsage] = useState(readUsage);
  const [photo, setPhoto] = useState(null);
  const [photoErr, setPhotoErr] = useState("");
  const pct = Math.min(100, Math.round((usage.count / Math.max(1, limit)) * 100));
  const over = usage.count >= limit;

  async function pick(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try { setPhoto(await readImage(file)); setPhotoErr(""); }
    catch (err) { setPhotoErr(err.message); }
  }

  async function send(e) {
    e.preventDefault();
    const q = text.trim();
    if ((!q && !photo) || busy || over) return;
    const shown = q || "(photo)";
    const image = photo;
    const next = [...msgs, { role: "user", content: shown, photo: !!image }];
    setMsgs(next);
    setText("");
    setPhoto(null);
    setBusy(true);
    setUsage(bumpUsage());
    saveQuestion(shown);
    const history = readHistory().slice(-9, -1);
    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          messages: next.map(({ role, content }) => ({ role, content })),
          context,
          history,
          image,
        }),
      });
      const d = await r.json();
      setMsgs([...next, { role: "assistant", content: d.reply || d.error || "No reply." }]);
    } catch {
      setMsgs([...next, { role: "assistant", content: "Could not reach the tutor." }]);
    }
    setBusy(false);
  }

  return (
    <aside className={"tutor-drawer" + (open ? " open" : "") + (page ? " page" : "")} aria-label="Study tutor" aria-hidden={!open}>
      <div className="tutor-head">
        <strong>Study tutor</strong>
        <button type="button" onClick={onClose} aria-label="Close tutor">×</button>
      </div>
      <div className="tutor-usage">
        <span>{usage.count} of {limit} messages today</span>
        <div className="tutor-bar"><i style={{ width: pct + "%" }} /></div>
        <span>{pct}% used</span>
      </div>
      <div className="tutor-log">
        {msgs.length === 0 && <p className="muted">Ask about a topic or send a photo of a problem. The tutor gives hints, not answers.</p>}
        {msgs.map((m, i) => (
          <p key={i} className={m.role === "user" ? "tutor-you" : "tutor-bot"}>
            {m.photo && <span className="muted">[photo] </span>}{m.content}
          </p>
        ))}
        {busy && <p className="muted">Thinking…</p>}
      </div>
      {photo && (
        <div className="tutor-photo">
          <img src={photo} alt="Attached photo" />
          <button type="button" onClick={() => setPhoto(null)}>Remove photo</button>
        </div>
      )}
      {photoErr && <p className="muted">{photoErr}</p>}
      {over && <p className="muted">Daily limit reached. Come back tomorrow or raise it in Settings.</p>}
      <form className="tutor-form" onSubmit={send}>
        <label className="tutor-attach">
          Photo
          <input type="file" accept="image/*" onChange={pick} hidden disabled={over} />
        </label>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask a question…" aria-label="Message the tutor" disabled={over} />
        <button type="submit" disabled={busy || over}>Send</button>
      </form>
    </aside>
  );
}
