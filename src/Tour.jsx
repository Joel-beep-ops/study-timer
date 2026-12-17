import { useEffect, useState } from "react";

const STEPS = [
  {
    view: "clock",
    title: "Welcome!",
    text: "Hi, I'm your study buddy. Let me show you around Focuzzz. It takes about a minute.",
  },
  {
    view: "clock",
    title: "Your timer",
    text: "Pick a length and press Start. Space starts or pauses, and R resets.",
  },
  {
    view: "clock",
    title: "Breaks",
    text: "When a session ends, you get a short break automatically. You can change how long it is in Settings.",
  },
  {
    view: "clock",
    title: "Your calendar",
    text: "Connect Google Calendar, then turn on “Use calendar instead of timer” in Settings. You'll see what you're doing right now, and how long is left.",
  },
  {
    view: "clock",
    title: "Fullscreen",
    text: "Press Fullscreen to show just the clock. Press Exit or Escape to go back.",
  },
  {
    view: "notes",
    title: "Notes",
    text: "Write anything you want to remember while you study. It's saved automatically.",
  },
  {
    view: "chat",
    title: "Study tutor",
    text: "Ask for hints, or send a photo of a problem. The tutor guides you step by step, but it won't give you the answers.",
  },
  {
    view: "settings",
    title: "Settings and sync",
    text: "Sign in with Google to keep your notes, stats and settings on every device. Change the look and text size here too.",
  },
];

export default function Tour({ open, onClose, onGo }) {
  const [i, setI] = useState(0);

  useEffect(() => {
    if (open) {
      setI(0);
      onGo(STEPS[0].view);
    }
  }, [open]);

  if (!open) return null;

  const step = STEPS[i];
  const last = i === STEPS.length - 1;
  const go = (n) => {
    setI(n);
    onGo(STEPS[n].view);
  };

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label="Tour">
      <div className="tour-card" key={i}>
        <div className="buddy tour-buddy" data-anim="idle" aria-hidden="true" />
        <h3 className="tour-title">{step.title}</h3>
        <p>{step.text}</p>
        <div className="tour-dots" aria-hidden="true">
          {STEPS.map((_, n) => (
            <span key={n} className={n === i ? "on" : ""} />
          ))}
        </div>
        <div className="tour-nav">
          <button type="button" className="tour-skip" onClick={onClose}>Skip</button>
          <div className="tour-buttons">
            {i > 0 && <button type="button" onClick={() => go(i - 1)}>Back</button>}
            <button type="button" className="tour-next" onClick={() => (last ? onClose() : go(i + 1))}>
              {last ? "Done" : "Next"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
