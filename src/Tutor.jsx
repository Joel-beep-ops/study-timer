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
    if (file.size > 1.5 * 1024 * 1024) return reject(new Error("photoSmall"));
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result);
    fr.onerror = () => reject(new Error("photoRead"));
    fr.readAsDataURL(file);
  });
}

export default function Tutor({ open, onClose, limit, context, page, t }) {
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
    catch (err) { setPhotoErr(t(err.message)); }
  }

  async function send(e) {
    e.preventDefault();
    const q = text.trim();
    if ((!q && !photo) || busy || over) return;
    const shown = q || t("photoTag");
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
      setMsgs([...next, { role: "assistant", content: d.reply || d.error || t("noReply") }]);
    } catch {
      setMsgs([...next, { role: "assistant", content: t("cantReach") }]);
    }
    setBusy(false);
  }

  return (
    <aside className={"tutor-drawer" + (open ? " open" : "") + (page ? " page" : "")} aria-label="Study tutor" aria-hidden={!open}>
      <div className="tutor-head">
        <strong>{t("tutorTitle")}</strong>
        <button type="button" onClick={onClose} aria-label={t("closeTutor")}>×</button>
      </div>
      <div className="tutor-usage">
        <span>{t("usageLine", { n: usage.count, limit })}</span>
        <div className="tutor-bar"><i style={{ width: pct + "%" }} /></div>
        <span>{t("pctUsed", { p: pct })}</span>
      </div>
      <div className="tutor-log">
        {msgs.length === 0 && <p className="muted">{t("tutorIntro")}</p>}
        {msgs.map((m, i) => (
          <p key={i} className={m.role === "user" ? "tutor-you" : "tutor-bot"}>
            {m.photo && <span className="muted">{t("photoTag")} </span>}{m.content}
          </p>
        ))}
        {busy && <p className="muted">{t("thinking")}</p>}
      </div>
      {photo && (
        <div className="tutor-photo">
          <img src={photo} alt={t("attachedPhoto")} />
          <button type="button" onClick={() => setPhoto(null)}>{t("removePhoto")}</button>
        </div>
      )}
      {photoErr && <p className="muted">{photoErr}</p>}
      {over && <p className="muted">{t("limitReached")}</p>}
      <form className="tutor-form" onSubmit={send}>
        <label className="tutor-attach">
          {t("photo")}
          <input type="file" accept="image/*" onChange={pick} hidden disabled={over} />
        </label>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t("askPh")} aria-label={t("msgTutor")} disabled={over} />
        <button type="submit" disabled={busy || over}>{t("send")}</button>
      </form>
    </aside>
  );
}
