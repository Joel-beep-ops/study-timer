import { useState } from "react";

const KEY = "focuzzz-tutor-usage";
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

export default function Tutor({ open, onClose, limit, context, page }) {
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [usage, setUsage] = useState(readUsage);
  const pct = Math.min(100, Math.round((usage.count / Math.max(1, limit)) * 100));
  const over = usage.count >= limit;

  async function send(e) {
    e.preventDefault();
    const q = text.trim();
    if (!q || busy || over) return;
    const next = [...msgs, { role: "user", content: q }];
    setMsgs(next);
    setText("");
    setBusy(true);
    setUsage(bumpUsage());
    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: next, context }),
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
        {msgs.length === 0 && <p className="muted">Ask about a topic. The tutor gives hints, not answers.</p>}
        {msgs.map((m, i) => (
          <p key={i} className={m.role === "user" ? "tutor-you" : "tutor-bot"}>{m.content}</p>
        ))}
        {busy && <p className="muted">Thinking…</p>}
      </div>
      {over && <p className="muted">Daily limit reached. Come back tomorrow or raise it in Settings.</p>}
      <form className="tutor-form" onSubmit={send}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask a question…" aria-label="Message the tutor" disabled={over} />
        <button type="submit" disabled={busy || over}>Send</button>
      </form>
    </aside>
  );
}
