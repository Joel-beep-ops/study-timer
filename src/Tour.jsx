import { useEffect, useState } from "react";

const STEPS = [
  { view: "clock", text: "Hi, I'm your study buddy! I'll show you around. This is your timer. Pick a length and press Start." },
  { view: "clock", text: "When a session ends, you get a short break automatically. You can change its length in Settings." },
  { view: "clock", text: "Connect Google Calendar, then turn on “Use calendar instead of timer” to see what you're doing right now." },
  { view: "clock", text: "Press Fullscreen to show just the clock. Press Exit or Escape to go back." },
  { view: "notes", text: "Write anything you want to remember on the Notes page." },
  { view: "chat", text: "Ask the study tutor for hints. It guides you, but it won't give you the answers." },
  { view: "settings", text: "Settings holds your look, your size, your stats and this tour. You can replay the tour anytime from here." },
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
    <div className="tour" role="dialog" aria-label="Tour">
      <div className="tour-card">
        <div className="buddy tour-buddy" data-anim="idle" aria-hidden="true" />
        <p>{step.text}</p>
        <div className="tour-nav">
          <button type="button" onClick={onClose}>Skip</button>
          <span className="tour-count">{i + 1} / {STEPS.length}</span>
          {i > 0 && <button type="button" onClick={() => go(i - 1)}>Back</button>}
          <button type="button" className="tour-next" onClick={() => (last ? onClose() : go(i + 1))}>
            {last ? "Done" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}
