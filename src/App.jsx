import { useEffect, useRef, useState } from "react";
import Tutor from "./Tutor.jsx";
import Tour from "./Tour.jsx";
import Setup from "./Setup.jsx";
import { LANGS, makeT } from "./i18n.js";
import { PALETTES, FONTS, BUDDIES } from "./data.js";
import { Button, Glass, SegmentedControl, Select, Slider, Switch, TabBar, Toolbar, ToolbarTitle } from "glisse";

const DEFAULTS = {
  lang: "en", setupDone: false, sound: "chime", volume: 1, vibrate: true,
  palette: 0, speed: 0.6, grain: 0.55, digit: "#ffffff",
  presets: [15, 25, 45], selected: 1,
  showCal: true, showNotes: true, notes: "", buddy: "player-1", uiSize: null, breakMin: 5, useCal: false, calConnected: false, tutorLimit: 30, tutorContext: "",
  clockFont: "Silkscreen", clockWeight: 700, clockWidth: 1.4, clockStyle: "glass",
  glassVariant: "regular", glassTint: "#ffffff", glassDepth: 0.55, glassBlur: 22,
};

function loadSettings() {
  try {
    const raw = localStorage.getItem("timer-settings-v3");
    if (!raw) return { ...DEFAULTS };
    const saved = JSON.parse(raw);
    // People who used the app before the setup screen existed skip it
    const migrate = saved.setupDone === undefined ? { setupDone: true } : {};
    return { ...DEFAULTS, ...saved, ...migrate };
  } catch { return { ...DEFAULTS }; }
}
function loadPhoto() {
  try { return localStorage.getItem("timer-photo"); } catch { return null; }
}

// Silent looping track: keeps the timer registered with the browser's Now Playing panel
function silentWavUrl() {
  const rate = 8000, n = rate;
  const buf = new ArrayBuffer(44 + n);
  const v = new DataView(buf);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, "RIFF"); v.setUint32(4, 36 + n, true); str(8, "WAVE");
  str(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
  str(36, "data"); v.setUint32(40, n, true);
  new Uint8Array(buf, 44).fill(128);
  return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
}

// Alert sounds: a few built-in tones, played at the chosen volume (louder than before)
function playAlert(kind, volume) {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    const master = ctx.createGain();
    master.gain.value = Math.max(0, Math.min(1, volume)) * 1.4;
    master.connect(ctx.destination);
    const tone = (freq, start, dur, type, peak) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(0, ctx.currentTime + start);
      g.gain.linearRampToValueAtTime(peak, ctx.currentTime + start + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
      o.connect(g); g.connect(master);
      o.start(ctx.currentTime + start); o.stop(ctx.currentTime + start + dur + 0.05);
    };
    if (kind === "bell") { tone(660, 0, 1.6, "sine", 0.7); tone(1320, 0, 1.0, "sine", 0.35); tone(1980, 0, 0.6, "sine", 0.2); }
    else if (kind === "beep") { [0, 0.25, 0.5].forEach((st) => tone(1000, st, 0.15, "square", 0.25)); }
    else if (kind === "soft") { tone(523, 0, 1.2, "sine", 0.5); tone(659, 0.3, 1.2, "sine", 0.4); }
    else { tone(880, 0, 0.9, "triangle", 0.7); tone(1320, 0.18, 1.1, "triangle", 0.6); }
    setTimeout(() => ctx.close().catch(() => {}), 2500);
  } catch {}
}

const GOOGLE_CLIENT_ID = "52551401453-eh8p14bfb4h33rjc9h12elf4uvrhdkg7.apps.googleusercontent.com";
const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

const timerIcon = (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="url(#focuzzz-grad)" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2M9.5 2.5h5" />
  </svg>
);
const tutorIcon = (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="url(#focuzzz-grad)" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 5h16v11H9l-5 4z" />
  </svg>
);
const notesIcon = (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="url(#focuzzz-grad)" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 8h6M9 12h6M9 16h4" />
  </svg>
);
const gear = (
  <svg viewBox="0 0 18 18" width="18" height="18" fill="none" stroke="url(#focuzzz-grad)" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
    <path d="M14.24 7.03 L16.42 7.34 L16.42 10.66 L14.24 10.97 L14.10 11.31 L15.42 13.07 L13.07 15.42 L11.31 14.10 L10.97 14.24 L10.66 16.42 L7.34 16.42 L7.03 14.24 L6.69 14.10 L4.93 15.42 L2.58 13.07 L3.90 11.31 L3.76 10.97 L1.58 10.66 L1.58 7.34 L3.76 7.03 L3.90 6.69 L2.58 4.93 L4.93 2.58 L6.69 3.90 L7.03 3.76 L7.34 1.58 L10.66 1.58 L10.97 3.76 L11.31 3.90 L13.07 2.58 L15.42 4.93 L14.10 6.69 Z" />
    <circle cx="9" cy="9" r="2.4" />
  </svg>
);

const STATS_KEY = "focuzzz-stats";
const GCAL_KEY = "focuzzz-gcal";
const ACCT_KEY = "focuzzz-account";
function loadStats() {
  try { const s = JSON.parse(localStorage.getItem(STATS_KEY)); if (s && s.days) return s; } catch {}
  return { total: 0, days: {} };
}

export default function App() {
  const [S, setS] = useState(loadSettings);
  const t = makeT(S.lang);
  const lang = LANGS.find((l) => l.code === S.lang) || LANGS[0];
  const fmtSpan = (sec) => {
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
    return h ? `${h}${t("unitH")} ${m}${t("unitMin")}` : `${m} ${t("unitMin")}`;
  };
  const [photo, setPhoto] = useState(loadPhoto);
  const [gsiTick, setGsiTick] = useState(0);
  const [eating, setEating] = useState(false);
  const [remaining, setRemaining] = useState(() => (loadSettings().presets[loadSettings().selected] || 25) * 60);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState("");
  const [events, setEvents] = useState(null);
  const [calConnected, setCalConnected] = useState(false);
  const [mode, setMode] = useState("focus");
  const [view, setView] = useState("clock");
  const [fsMode, setFsMode] = useState(false);
  const [tourOpen, setTourOpen] = useState(() => {
    try { return !localStorage.getItem("focuzzz-tour-done"); } catch { return false; }
  });
  function closeTour() {
    setTourOpen(false);
    try { localStorage.setItem("focuzzz-tour-done", "1"); } catch {}
  }
  const [wide, setWide] = useState(() => window.matchMedia("(min-width: 521px)").matches);
  const uiScale = S.uiSize ?? (wide ? 0.8 : 1);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 521px)");
    const onChange = () => setWide(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  useEffect(() => {
    document.documentElement.style.setProperty("--ui-scale", String(uiScale));
  }, [uiScale]);
  useEffect(() => {
    document.documentElement.lang = lang.code;
  }, [lang.code]);
  const fsActive = fsMode && view === "clock";
  const [stats, setStats] = useState(loadStats);
  const [now, setNow] = useState(() => Date.now());
  const tokenRef = useRef(null);
  const expRef = useRef(0);
  const gsiRef = useRef(null);
  const [account, setAccount] = useState(() => {
    try { return JSON.parse(localStorage.getItem(ACCT_KEY)); } catch { return null; }
  });
  const [syncMsg, setSyncMsg] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [cookieOk, setCookieOk] = useState(() => {
    try { return !!localStorage.getItem("focuzzz-cookies-ok"); } catch { return true; }
  });
  function acceptCookies() {
    setCookieOk(true);
    try { localStorage.setItem("focuzzz-cookies-ok", "1"); } catch {}
  }
  const audioRef = useRef(null);
  const [audioSrc] = useState(() => silentWavUrl());

  const totalSec = (S.presets[S.selected] || 25) * 60;
  const update = (patch) => setS((prev) => ({ ...prev, ...patch }));

  // Account sync (Google sign-in, saved in a database)
  async function handleCred(resp) {
    try {
      const r = await fetch("/api/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ credential: resp.credential }),
      });
      const d = await r.json();
      if (!r.ok) { setSyncMsg(t("signInFailed")); return; }
      const acc = { name: d.name, email: d.email, session: d.session, exp: d.expires };
      try { localStorage.setItem(ACCT_KEY, JSON.stringify(acc)); } catch {}
      setAccount(acc);
      pull(acc.session);
    } catch { setSyncMsg(t("signInFailed")); }
  }
  async function pull(token) {
    try {
      const r = await fetch("/api/sync", { headers: { authorization: "Bearer " + token } });
      if (r.status === 401) { signOut(); setSyncMsg(t("sessionEnded")); return; }
      const d = await r.json();
      if (d.data && d.data.settings) {
        setS({ ...DEFAULTS, ...d.data.settings, setupDone: true });
        if (d.data.stats) setStats(d.data.stats);
        setSyncMsg(t("synced"));
        if (d.data.settings.calConnected) requestCalendar({ prompt: "" });
      } else {
        await push(token);
      }
    } catch { setSyncMsg(t("couldNotSync")); }
  }
  async function push(token) {
    try {
      const r = await fetch("/api/sync", {
        method: "PUT",
        headers: { "content-type": "application/json", authorization: "Bearer " + token },
        body: JSON.stringify({ data: { settings: S, stats } }),
      });
      setSyncMsg(r.ok ? t("synced") : t("couldNotSync"));
    } catch { setSyncMsg(t("couldNotSync")); }
  }
  function signOut() {
    const token = account && account.session;
    try { localStorage.removeItem(ACCT_KEY); } catch {}
    setAccount(null);
    setSyncMsg("");
    if (token) fetch("/api/session", { method: "DELETE", headers: { authorization: "Bearer " + token } }).catch(() => {});
  }
  async function deleteSyncedData() {
    const token = account && account.session;
    try {
      const r = await fetch("/api/sync", { method: "DELETE", headers: { authorization: "Bearer " + token } });
      if (!r.ok) { setSyncMsg(t("couldNotDelete")); return; }
      setConfirmDelete(false);
      signOut();
      setSyncMsg("");
    } catch { setSyncMsg(t("couldNotDelete")); }
  }
  // First load: pull the saved account's data
  useEffect(() => {
    if (account && account.exp > Date.now()) pull(account.session);
  }, []);
  // Save changes to the account (a few seconds after the last change)
  useEffect(() => {
    if (!account || account.exp < Date.now()) return undefined;
    const id = setTimeout(() => push(account.session), 2000);
    return () => clearTimeout(id);
  }, [S, stats]);
  // Show the Google sign-in button while signed out
  useEffect(() => {
    if (account) return undefined;
    let tries = 0;
    const iv = setInterval(() => {
      tries += 1;
      if (window.google && window.google.accounts && window.google.accounts.id && gsiRef.current) {
        clearInterval(iv);
        window.google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: handleCred, auto_select: true });
        window.google.accounts.id.renderButton(gsiRef.current, { theme: "outline", size: "large", shape: "pill", text: "signin_with" });
      } else if (tries > 40) {
        clearInterval(iv);
      }
    }, 250);
    return () => clearInterval(iv);
  }, [account, S.setupDone, gsiTick]);

  // Clock-only fullscreen
  useEffect(() => {
    document.body.classList.toggle("clock-fs", fsActive);
    const onKey = (e) => { if (e.key === "Escape") exitFs(); };
    const onFsChange = () => { if (!document.fullscreenElement) setFsMode(false); };
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFsChange);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFsChange);
    };
  }, [fsActive]);
  function enterFs() {
    setFsMode(true);
    document.documentElement.requestFullscreen?.().catch(() => {});
  }
  function exitFs() {
    setFsMode(false);
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  }

  // Stay signed in: reuse the saved calendar token, or reconnect quietly
  useEffect(() => {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(GCAL_KEY)); } catch {}
    if (saved && saved.exp > Date.now()) {
      tokenRef.current = saved.token;
      expRef.current = saved.exp;
      setCalConnected(true);
      loadToday();
      return undefined;
    }
    if (S.calConnected) {
      const tm = setTimeout(() => requestCalendar({ prompt: "" }), 1500);
      return () => clearTimeout(tm);
    }
    return undefined;
  }, []);
  useEffect(() => {
    const id = setInterval(() => {
      if (!tokenRef.current) return;
      if (Date.now() > expRef.current) requestCalendar({ prompt: "" });
      else loadToday();
    }, 5 * 60 * 1000);
    return () => clearInterval(id);
  }, []);
  // Keyboard: Space start/pause, R reset, F fullscreen (not while typing)
  useEffect(() => {
    const onKey = (e) => {
      const tg = e.target;
      if (tg && (tg.tagName === "INPUT" || tg.tagName === "TEXTAREA" || tg.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey || view !== "clock" || !S.setupDone) return;
      const k = e.key.toLowerCase();
      if (e.code === "Space") { e.preventDefault(); toggle(); }
      else if (k === "r") reset();
      else if (k === "f") enterFs();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, running, remaining, S.setupDone]);

  // Save settings
  useEffect(() => {
    try { localStorage.setItem("timer-settings-v3", JSON.stringify(S)); } catch {}
  }, [S]);
  useEffect(() => {
    try { localStorage.setItem(STATS_KEY, JSON.stringify(stats)); } catch {}
  }, [stats]);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(id);
  }, []);
  // Count focused seconds (one per tick while focusing)
  useEffect(() => {
    if (!running || mode !== "focus") return;
    const day = new Date().toDateString();
    setStats((st) => ({ total: st.total + 1, days: { ...st.days, [day]: (st.days[day] || 0) + 1 } }));
  }, [remaining]);

  // Apply look to the page
  useEffect(() => {
    const p = PALETTES[S.palette] || PALETTES[0];
    const st = document.documentElement.style;
    st.setProperty("--g1", p[0]); st.setProperty("--g2", p[1]);
    st.setProperty("--g3", p[2]); st.setProperty("--g4", p[3]);
    st.setProperty("--speed", String(S.speed));
    st.setProperty("--grain", String(S.grain));
    st.setProperty("--digit", S.digit);
    st.setProperty("--clock-font", `"${S.clockFont}"`);
    st.setProperty("--clock-weight", String(S.clockWeight));
    st.setProperty("--clock-width", String(S.clockWidth));
    st.setProperty("--glass-blur", `${S.glassBlur}px`);
  }, [S]);

  useEffect(() => {
    const st = document.documentElement.style;
    if (photo) st.setProperty("--photo-bg", `url("${photo}")`);
    else st.removeProperty("--photo-bg");
  }, [photo]);

  // Timer tick
  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => setRemaining((r) => (r > 0 ? r - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, [running]);
  // Phases: focus -> break -> focus
  useEffect(() => {
    if (!running || remaining > 0) return;
    if (mode === "focus" && S.breakMin > 0) {
      setMode("break"); setRemaining(S.breakMin * 60); setStatus(t("statusBreak")); notify(t("nBreakT"), t("nBreakB"));
    } else if (mode === "break") {
      setRunning(false); setMode("focus"); setRemaining(totalSec); setStatus(t("statusBreakOver")); notify(t("nOverT"), t("nOverB"));
    } else {
      setRunning(false); setRemaining(totalSec); setStatus(t("statusComplete")); notify(t("nDoneT"), t("nDoneB"));
    }
  }, [remaining, running, mode]);

  // Title, media panel and silent track follow the timer
  useEffect(() => {
    document.title = (running ? fmt(remaining) + " · " : "") + "Focuzzz";
    const audio = audioRef.current;
    if (running) audio?.play().catch(() => {}); else audio?.pause();
    if ("mediaSession" in navigator) {
      navigator.mediaSession.playbackState = running ? "playing" : "paused";
      navigator.mediaSession.metadata = new MediaMetadata({ title: fmt(remaining) + " · Focuzzz", artist: "Focuzzz", album: "Focuzzz" });
      navigator.mediaSession.setActionHandler("play", () => toggle());
      navigator.mediaSession.setActionHandler("pause", () => toggle());
      navigator.mediaSession.setActionHandler("stop", () => reset());
    }
  });

  // Session-end alerts: a short chime, plus a notification when the tab is hidden
  function notify(title, body) {
    playAlert(S.sound, S.volume);
    try { if (S.vibrate && navigator.vibrate) navigator.vibrate([300, 150, 300]); } catch {}
    try {
      if ("Notification" in window && Notification.permission === "granted" && document.hidden) new Notification(title, { body });
    } catch {}
  }
  function toggle() {
    if (running) {
      setRunning(false);
      setStatus(t("paused"));
    } else {
      if (remaining === 0) setRemaining(totalSec);
      setStatus("");
      setRunning(true);
    }
  }
  function reset() {
    setMode("focus");
    setRunning(false);
    setRemaining(totalSec);
    setStatus("");
  }
  function pickPreset(index) {
    setMode("focus");
    setRunning(false);
    update({ selected: index });
    setRemaining(S.presets[index] * 60);
    setStatus("");
  }

  // Google Calendar (read-only, today's events). The token is saved in this browser
  // and refreshed quietly when it expires, so you stay signed in.
  function requestCalendar(opts) {
    if (!window.google || GOOGLE_CLIENT_ID.startsWith("PASTE")) return false;
    const client = google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: "https://www.googleapis.com/auth/calendar.readonly",
      callback: (resp) => {
        if (!resp.access_token) return;
        tokenRef.current = resp.access_token;
        expRef.current = Date.now() + (Number(resp.expires_in || 3600) - 60) * 1000;
        try { localStorage.setItem(GCAL_KEY, JSON.stringify({ token: resp.access_token, exp: expRef.current })); } catch {}
        setCalConnected(true);
        update({ calConnected: true });
        loadToday();
      },
    });
    client.requestAccessToken(opts);
    return true;
  }
  function connectCalendar() {
    if (!requestCalendar({})) setStatus(t("connectClientId"));
  }
  async function loadToday() {
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const end = new Date(start); end.setDate(end.getDate() + 1);
    const url = "https://www.googleapis.com/calendar/v3/calendars/primary/events?" + new URLSearchParams({
      timeMin: start.toISOString(), timeMax: end.toISOString(), singleEvents: "true", orderBy: "startTime",
    });
    const res = await fetch(url, { headers: { Authorization: "Bearer " + tokenRef.current } });
    if (res.status === 401) { requestCalendar({ prompt: "" }); return; }
    const data = await res.json();
    setEvents(data.items || []);
  }

  // Background photo
  function onPhoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result.length > 4_000_000) { setStatus(t("photoLarge")); return; }
      try { localStorage.setItem("timer-photo", reader.result); } catch {}
      setPhoto(reader.result);
    };
    reader.readAsDataURL(file);
  }
  function removePhoto() {
    try { localStorage.removeItem("timer-photo"); } catch {}
    setPhoto(null);
  }

  // Quick resets
  const resetKeys = (keys) => setS((prev) => {
    const next = { ...prev };
    keys.forEach((k) => { next[k] = JSON.parse(JSON.stringify(DEFAULTS[k])); });
    return next;
  });

  // Setup is done (or skipped): apply the timer length and optionally start the tour
  function finishSetup(showTour) {
    setS((prev) => ({ ...prev, setupDone: true }));
    setRemaining((S.presets[S.selected] || 25) * 60);
    if (showTour) setTourOpen(true);
    else closeTour();
  }

  const frosted = S.clockStyle !== "solid";
  const glassVars = {
    "--lg-glass-depth": S.glassDepth,
    "--lg-blur": `${Math.max(0, S.glassBlur / 10)}px`,
  };

  const buddy = BUDDIES.find((b) => b.id === S.buddy) || BUDDIES[0];
  const buddyAnim = eating ? "eat" : running ? "sit" : "idle";
  const ba = buddy[buddyAnim];
  const timed = (events || []).filter((e) => e.start && e.start.dateTime);
  const cur = timed.find((e) => new Date(e.start.dateTime) <= now && now < new Date(e.end.dateTime));
  const curLeft = cur ? Math.max(0, Math.floor((new Date(cur.end.dateTime) - now) / 1000)) : 0;
  const showCalTimer = S.useCal && events !== null;
  const today = stats.days[new Date(now).toDateString()] || 0;
  const timeLabel = (r) => (r === totalSec || r === 0 ? t("start") : t("resume"));
  // Tutor gets the reply language along with the saved memory
  const tutorContext = `Reply in ${lang.tutor}.\n${S.tutorContext}`;

  if (!S.setupDone) {
    return (
      <>
        <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
          <defs>
            <linearGradient id="focuzzz-grad" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0" stopColor="#1d4f6b" />
              <stop offset="0.5" stopColor="#2e7a86" />
              <stop offset="1" stopColor="#e8a33a" />
            </linearGradient>
          </defs>
        </svg>
        <Setup S={S} update={update} t={t} BUDDIES={BUDDIES} PALETTES={PALETTES} account={account} gsiRef={gsiRef} onAccount={() => setGsiTick((n) => n + 1)} onFinish={finishSetup} />
      </>
    );
  }

  return (
    <>
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <defs>
          <linearGradient id="focuzzz-grad" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#1d4f6b" />
            <stop offset="0.5" stopColor="#2e7a86" />
            <stop offset="1" stopColor="#e8a33a" />
          </linearGradient>
        </defs>
      </svg>
      <div className="mesh" aria-hidden="true"><i /><i /><i /><i /></div>
      <div className="photo" aria-hidden="true" style={{ display: photo ? "block" : "none" }} />
      <div className="grain" aria-hidden="true" />
      <audio ref={audioRef} src={audioSrc} loop preload="auto" />

      <header className="header">
        <Toolbar
          aria-label="Focuzzz"
          items={[
            <img src="/logo-mark.svg" alt="" width="26" height="26" className="app-logo" />,
            <ToolbarTitle title="Focuzzz" subtitle={running ? fmt(remaining) : t("ready")} />,
          ]}
        />
      </header>

      <main className="app">
        {view === "clock" && (
          <div className="view-enter">
            {fsActive && <button type="button" className="fs-exit" onClick={exitFs}>{t("exit")}</button>}
            {(running || mode === "break") && (
              <div className={running ? "label running" : "label"}><span className="dot" />{mode === "break" ? t("breakLabel") : t("focusing")}</div>
            )}

            <button className="buddy" type="button" aria-label={t("buddyLabel")}
              data-anim={buddyAnim}
              style={{ backgroundImage: `url(${buddy.src})`, backgroundSize: buddy.size, "--y": `${ba.y}px`, "--n": ba.n, "--dur": ba.dur, animationIterationCount: ba.iter }}
              onClick={() => setEating(true)} onAnimationEnd={() => setEating(false)} />
            <div className="clock-wrap">
              {showCalTimer ? (
                <div className="time-cal">
                  {cur ? (<>{cur.summary || t("untitled")}<small>{t("leftTime", { t: fmtSpan(curLeft) })}</small></>) : t("nothingNow")}
                </div>
              ) : (
                <div className={frosted ? "time frosted" : "time"} aria-label={t("timeLeftAria", { t: fmt(remaining) })}>{fmt(remaining)}</div>
              )}
            </div>

            <div className="status">{status}</div>

            <SegmentedControl
              aria-label={t("sessionLength")}
              items={S.presets.map((m, i) => ({ value: String(i), label: t("minLabel", { m }) }))}
              value={String(S.selected)}
              onValueChange={(v) => pickPreset(Number(v))}
            />

            <div className="controls">
              <Button variant="filled" onClick={toggle}>{running ? t("pause") : timeLabel(remaining)}</Button>
              <Button onClick={reset}>{t("reset")}</Button>
              <Button onClick={enterFs}>{t("fullscreen")}</Button>
            </div>

            <div className="widgets">
              {S.showCal && (
                <Glass className="panel" variant={S.glassVariant} style={glassVars}>
                  <div className="label">{t("today")}</div>
                  {!calConnected && <div className="row"><Button onClick={connectCalendar}>{S.calConnected ? t("reconnectCal") : t("connectCal")}</Button></div>}
                  {events && (events.length ? (
                    <ul>
                      {events.map((ev) => (
                        <li key={ev.id} className={cur && cur.id === ev.id ? "now" : undefined}>
                          <span>{ev.summary || t("untitled")}</span>
                          <span>{ev.start.dateTime ? new Date(ev.start.dateTime).toLocaleTimeString(lang.locale, { hour: "2-digit", minute: "2-digit" }) : t("allDay")}</span>
                        </li>
                      ))}
                    </ul>
                  ) : <p className="muted">{t("noEvents")}</p>)}
                </Glass>
              )}
            </div>
          </div>
        )}
        {view === "notes" && (
          <div className="widgets view-enter">
            <h2 className="page-title">{t("navNotes")}</h2>
            {S.showNotes && (
              <Glass className="panel" variant={S.glassVariant} style={glassVars}>
                <div className="label">{t("navNotes")}</div>
                <textarea
                  aria-label={t("navNotes")}
                  placeholder={t("notesPh")}
                  value={S.notes}
                  onChange={(e) => update({ notes: e.target.value })}
                />
              </Glass>
            )}
          </div>
        )}
        <div hidden={view !== "chat"}>
          <h2 className="page-title">{t("navChat")}</h2>
          <Tutor open page onClose={() => setView("clock")} limit={S.tutorLimit} context={tutorContext} t={t} />
        </div>
        <section className="page" hidden={view !== "settings"} aria-label={t("navSettings")}>
          <h2 className="page-title">{t("navSettings")}</h2>
          <div className="settings">
            <div className="account-card">
              {account ? (
                <>
                  <div className="account-avatar" aria-hidden="true">{(account.name || "?").charAt(0).toUpperCase()}</div>
                  <h3>{account.name}</h3>
                  <p className="muted"><span className="sync-dot" />{syncMsg || t("syncedAcross")}</p>
                  <div className="row">
                    <Button onClick={signOut}>{t("signOut")}</Button>
                  </div>
                  {!confirmDelete ? (
                    <button type="button" className="danger-link" onClick={() => setConfirmDelete(true)}>{t("deleteData")}</button>
                  ) : (
                    <div className="confirm-delete">
                      <p>{t("deleteText")}</p>
                      <div className="row">
                        <Button destructive onClick={deleteSyncedData}>{t("yesDelete")}</Button>
                        <Button onClick={() => setConfirmDelete(false)}>{t("cancel")}</Button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="account-avatar" aria-hidden="true">F</div>
                  <h3>{t("syncTitle")}</h3>
                  <p className="muted">{t("syncText")}</p>
                  <div ref={gsiRef} className="gsi-wrap" />
                </>
              )}
            </div>
            <div className="group">
              <div className="group-title">{t("grpLang")}</div>
              <Select aria-label={t("grpLang")} items={LANGS.map((l) => ({ value: l.code, label: l.name }))} value={S.lang} onValueChange={(v) => update({ lang: v })} />
            </div>
            <div className="group">
              <div className="group-title">{t("grpBuddy")}</div>
              <div className="buddy-picker" role="radiogroup" aria-label={t("buddyLabel")}>
                {BUDDIES.map((b) => {
                  const on = S.buddy === b.id;
                  return (
                    <button key={b.id} type="button" role="radio" aria-checked={on}
                      className={"buddy-card" + (on ? " on" : "")}
                      onClick={() => update({ buddy: b.id })}>
                      <span className="buddy-preview" style={{ backgroundImage: `url(${b.src})`, backgroundSize: b.size, "--y": `${b.idle.y}px`, "--n": b.idle.n, "--dur": b.idle.dur }} />
                      <span className="buddy-name">{b.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="group">
              <div className="group-title">{t("grpSize")}</div>
              <label className="field">{t("sizeLabel")}<Slider aria-label={t("sizeLabel")} min={0.8} max={1.3} step={0.05} value={uiScale} onValueChange={(v) => update({ uiSize: v })} style={{ width: 200 }} /></label>
              <p className="muted">{Math.round(uiScale * 100)}%</p>
            </div>
            <div className="group">
              <div className="group-title">{t("grpHelp")}</div>
              <div className="row">
                <Button onClick={() => setTourOpen(true)}>{t("replayTour")}</Button>
                <Button onClick={() => { if ("Notification" in window) Notification.requestPermission(); }}>{t("allowNotif")}</Button>
                <Button onClick={() => update({ setupDone: false })}>{t("runSetup")}</Button>
              </div>
              <p className="muted">{t("shortcuts")}</p>
            </div>
            <div className="group">
              <div className="group-title">{t("grpStats")}</div>
              <p className="stats-line">{t("statsLine", { today: fmtSpan(today), total: fmtSpan(stats.total) })}</p>
            </div>
            <div className="group">
              <div className="group-title">{t("grpAlerts")}</div>
              <label className="field">{t("alertSound")}
                <Select aria-label={t("alertSound")} value={S.sound} onValueChange={(v) => update({ sound: v })}
                  items={[{ value: "chime", label: t("soundChime") }, { value: "bell", label: t("soundBell") }, { value: "beep", label: t("soundBeep") }, { value: "soft", label: t("soundSoft") }]} />
              </label>
              <label className="field">{t("volume")}<Slider aria-label={t("volume")} min={0} max={1} step={0.05} value={S.volume} onValueChange={(v) => update({ volume: v })} style={{ width: 200 }} /></label>
              <label className="field">{t("vibrate")}<Switch aria-label={t("vibrate")} checked={S.vibrate} onCheckedChange={(v) => update({ vibrate: v })} /></label>
              <div className="row"><Button onClick={() => playAlert(S.sound, S.volume)}>{t("preview")}</Button></div>
            </div>
            <div className="group">
              <div className="group-title">{t("grpStudy")}</div>
              <label className="field">{t("useCal")}<Switch aria-label={t("useCal")} checked={S.useCal} onCheckedChange={(v) => update({ useCal: v })} /></label>
              {!calConnected && <p className="muted">{t("connectFirst")}</p>}
              <label className="field">{t("breakLen")}<input type="number" min="0" max="60" value={S.breakMin} onChange={(e) => update({ breakMin: Math.max(0, Math.min(60, Number(e.target.value) || 0)) })} /></label>
              <label className="field">{t("tutorPerDay")}<input type="number" min="1" max="500" value={S.tutorLimit} onChange={(e) => update({ tutorLimit: Math.max(1, Math.min(500, Number(e.target.value) || 1)) })} /></label>
              <label className="field tutor-memory">{t("tutorMemory")}<textarea aria-label={t("tutorMemory")} value={S.tutorContext} onChange={(e) => update({ tutorContext: e.target.value.slice(0, 1500) })} placeholder={t("tutorMemoryPh")} /></label>
            </div>
            <section className="group">
              <div className="group-title">{t("grpBg")}</div>
              <div className="palette" role="group" aria-label={t("bgColor")}>
                {PALETTES.map((p, i) => (
                  <button
                    key={i}
                    type="button"
                    className="swatch"
                    aria-label={t("colorPreset", { i: i + 1 })}
                    aria-pressed={S.palette === i}
                    style={{ background: `linear-gradient(135deg, ${p[1]}, ${p[2]})` }}
                    onClick={() => update({ palette: i })}
                  />
                ))}
              </div>
              <label className="field">{t("bgPhoto")}<input type="file" accept="image/*" onChange={onPhoto} /></label>
              <div className="row"><Button onClick={removePhoto}>{t("removePhoto")}</Button><Button onClick={() => resetKeys(["palette", "speed", "grain"])}>{t("resetBg")}</Button></div>
            </section>

            <section className="group">
              <div className="group-title">{t("grpClock")}</div>
              <label className="field">{t("font")}
                <Select aria-label={t("font")} items={FONTS.map((f) => ({ value: f, label: f }))} value={S.clockFont} onValueChange={(v) => update({ clockFont: v })} />
              </label>
              <label className="field">{t("style")}
                <SegmentedControl aria-label={t("clockStyle")} items={[{ value: "glass", label: t("frosted") }, { value: "solid", label: t("solid") }]} value={S.clockStyle} onValueChange={(v) => update({ clockStyle: v })} />
              </label>
              <label className="field">{t("digitColor")}<input type="color" value={S.digit} onChange={(e) => update({ digit: e.target.value })} /></label>
              <label className="field">{t("width")}
                <Slider aria-label={t("width")} min={0.6} max={1.6} step={0.05} value={S.clockWidth} onValueChange={(v) => update({ clockWidth: v })} style={{ width: 200 }} />
              </label>
              <div className="row"><Button onClick={() => resetKeys(["clockFont", "clockWeight", "clockWidth", "clockStyle", "digit"])}>{t("resetClock")}</Button></div>
            </section>

            <section className="group">
              <div className="group-title">{t("grpTimer")}</div>
              {[0, 1, 2].map((i) => (
                <label className="field" key={i}>{t("presetN", { i: i + 1 })}
                  <input type="number" min={1} max={240} value={S.presets[i]}
                    onChange={(e) => {
                      const presets = [...S.presets];
                      presets[i] = Math.min(240, Math.max(1, Math.round(Number(e.target.value)) || 1));
                      update({ presets });
                      if (S.selected === i && !running) setRemaining(presets[i] * 60);
                    }} />
                </label>
              ))}
              <div className="row"><Button onClick={() => resetKeys(["presets", "selected"])}>{t("resetPresets")}</Button></div>
            </section>

            <section className="group">
              <div className="group-title">{t("grpWidgets")}</div>
              <label className="field">{t("showCal")}<Switch aria-label={t("showCal")} checked={S.showCal} onCheckedChange={(v) => update({ showCal: v })} /></label>
              <label className="field">{t("showNotes")}<Switch aria-label={t("showNotes")} checked={S.showNotes} onCheckedChange={(v) => update({ showNotes: v })} /></label>
              <div className="row"><Button onClick={() => resetKeys(["showCal", "showNotes"])}>{t("resetWidgets")}</Button></div>
            </section>

            <section className="group">
              <div className="group-title">{t("grpGlass")}</div>
              <label className="field">{t("glassStyle")}
                <SegmentedControl aria-label={t("glassStyle")} items={[{ value: "regular", label: t("frosted") }, { value: "clear", label: t("clear") }]} value={S.glassVariant} onValueChange={(v) => update({ glassVariant: v })} />
              </label>
              <label className="field">{t("refraction")}
                <Slider aria-label={t("refraction")} min={0} max={1} step={0.05} value={S.glassDepth} onValueChange={(v) => update({ glassDepth: v })} style={{ width: 200 }} />
              </label>
              <label className="field">{t("frost")}
                <Slider aria-label={t("frost")} min={0} max={40} step={1} value={S.glassBlur} onValueChange={(v) => update({ glassBlur: v })} style={{ width: 200 }} />
              </label>
              <label className="field">{t("tint")}<input type="color" value={S.glassTint} onChange={(e) => update({ glassTint: e.target.value })} /></label>
              <div className="row"><Button onClick={() => resetKeys(["glassVariant", "glassTint", "glassDepth", "glassBlur"])}>{t("resetGlass")}</Button></div>
            </section>

            <section className="group">
              <div className="group-title">{t("grpMotion")}</div>
              <label className="field">{t("motionSpeed")}
                <Slider aria-label={t("motionSpeed")} min={0.25} max={3} step={0.25} value={S.speed} onValueChange={(v) => update({ speed: v })} style={{ width: 200 }} />
              </label>
              <label className="field">{t("grain")}
                <Slider aria-label={t("grain")} min={0} max={1} step={0.05} value={S.grain} onValueChange={(v) => update({ grain: v })} style={{ width: 200 }} />
              </label>
            </section>

            <div className="row"><Button variant="filled" onClick={() => setView("clock")}>{t("done")}</Button><Button destructive onClick={() => { setS({ ...DEFAULTS, lang: S.lang, setupDone: true }); setRemaining(DEFAULTS.presets[DEFAULTS.selected] * 60); setRunning(false); }}>{t("resetAll")}</Button></div>
          </div>
        </section>
        <footer className="app-footer">
          <a className="coffee-link" href="/buymeacoffee/">{t("coffee")}</a>
          <p>{t("rights")}</p>
          <p>{t("devBy")} · <a href="/privacy/">{t("privacy")}</a> · <a href="/terms/">{t("terms")}</a></p>
        </footer>
        {!cookieOk && (
          <div className="cookie-bar" role="region" aria-label="Cookie notice">
            <p>{t("cookieText")} <a href="/privacy/">{t("learnMore")}</a></p>
            <button type="button" onClick={acceptCookies}>{t("ok")}</button>
          </div>
        )}
        <TabBar
          className="bottom-nav"
          aria-label={t("navSettings")}
          value={view}
          onValueChange={(v) => setView(v)}
          items={[
            { value: "clock", label: t("navClock"), icon: timerIcon },
            { value: "notes", label: t("navNotes"), icon: notesIcon },
            { value: "chat", label: t("navChat"), icon: tutorIcon },
            { value: "settings", label: t("navSettings"), icon: gear },
          ]}
        />
        <Tour open={tourOpen} onClose={closeTour} onGo={setView} t={t} />
      </main>
    </>
  );
}
