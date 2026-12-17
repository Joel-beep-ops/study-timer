import { useEffect, useState } from "react";

const STEPS = [
  { view: "clock", t: "t1" },
  { view: "clock", t: "t2" },
  { view: "clock", t: "t3" },
  { view: "clock", t: "t4" },
  { view: "clock", t: "t5" },
  { view: "notes", t: "t6" },
  { view: "chat", t: "t7" },
  { view: "settings", t: "t8" },
];

export default function Tour({ open, onClose, onGo, t }) {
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
        <h3 className="tour-title">{t(step.t + "T")}</h3>
        <p>{t(step.t + "x")}</p>
        <div className="tour-dots" aria-hidden="true">
          {STEPS.map((_, n) => (
            <span key={n} className={n === i ? "on" : ""} />
          ))}
        </div>
        <div className="tour-nav">
          <button type="button" className="tour-skip" onClick={onClose}>{t("skip")}</button>
          <div className="tour-buttons">
            {i > 0 && <button type="button" onClick={() => go(i - 1)}>{t("back")}</button>}
            <button type="button" className="tour-next" onClick={() => (last ? onClose() : go(i + 1))}>
              {last ? t("done") : t("next")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
