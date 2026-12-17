import { useState } from "react";

export default function Tutor() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(e) {
    e.preventDefault();
    const q = text.trim();
    if (!q || busy) return;
    const next = [...msgs, { role: "user", content: q }];
    setMsgs(next);
    setText("");
    setBusy(true);
    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      const d = await r.json();
      setMsgs([...next, { role: "assistant", content: d.reply || d.error || "No reply." }]);
    } catch {
      setMsgs([...next, { role: "assistant", content: "Could not reach the tutor." }]);
    }
    setBusy(false);
  }

  return (
    <div className="tutor">
      <button className="tutor-toggle" type="button" onClick={() => setOpen((o) => !o)}>
        {open ? "Close tutor" : "Ask the study tutor"}
      </button>
      {open && (
        <div className="tutor-panel">
          <div className="tutor-log">
            {msgs.length === 0 && <p className="muted">Ask about a topic. The tutor gives hints, not answers.</p>}
            {msgs.map((m, i) => (
              <p key={i} className={m.role === "user" ? "tutor-you" : "tutor-bot"}>{m.content}</p>
            ))}
            {busy && <p className="muted">Thinking…</p>}
          </div>
          <form className="tutor-form" onSubmit={send}>
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask a question…" aria-label="Message the tutor" />
            <button type="submit" disabled={busy}>Send</button>
          </form>
        </div>
      )}
    </div>
  );
}
