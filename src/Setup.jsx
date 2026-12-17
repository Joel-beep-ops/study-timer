import { useEffect, useState } from "react";
import { Button, Glass, Slider, Switch } from "glisse";
import { LANGS, HELLOS } from "./i18n.js";

const STEPS = ["lang", "account", "buddy", "look", "size", "timer", "tutor", "notif", "cal", "done"];

// First-run setup, in the same look as the app: gradient background, glass panels, glisse controls.
export default function Setup({ S, update, t, BUDDIES, PALETTES, account, gsiRef, onAccount, onFinish }) {
  const [hello, setHello] = useState(0);
  const [helloDone, setHelloDone] = useState(false);
  const [step, setStep] = useState("lang");
  const [notifState, setNotifState] = useState("");

  // Hello intro: words cycle, then the language step appears
  useEffect(() => {
    if (helloDone) return undefined;
    if (hello < HELLOS.length - 1) {
      const id = setTimeout(() => setHello((h) => h + 1), 450);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => setHelloDone(true), 900);
    return () => clearTimeout(id);
  }, [hello, helloDone]);

  // Ask the app to draw the Google button when this step appears
  useEffect(() => {
    if (step === "account" && !account) onAccount();
  }, [step, account]);

  const background = (
    <>
      <div className="mesh" aria-hidden="true"><i /><i /><i /><i /></div>
      <div className="grain" aria-hidden="true" />
    </>
  );

  if (!helloDone) {
    return (
      <div className="setup setup-hello" onClick={() => setHelloDone(true)} role="button" tabIndex={0} aria-label="Hello">
        {background}
        <span key={hello} className="hello-word">{HELLOS[hello]}</span>
      </div>
    );
  }

  const index = STEPS.indexOf(step);
  const progress = ((index + 1) / STEPS.length) * 100;
  const next = () => setStep(STEPS[Math.min(STEPS.length - 1, index + 1)]);
  const back = () => setStep(STEPS[Math.max(0, index - 1)]);
  const session = S.presets[S.selected] || 25;
  const lang = LANGS.find((l) => l.code === S.lang) || LANGS[0];

  function askNotifications() {
    if (!("Notification" in window)) { setNotifState(t("sNotifX")); return; }
    Notification.requestPermission().then((p) => setNotifState(p === "granted" ? t("synced") : ""));
  }

  return (
    <div className="setup" lang={lang.locale}>
      {background}
      <div className="setup-top">
        <div className="setup-bar" aria-hidden="true"><i style={{ width: progress + "%" }} /></div>
        <div className="setup-meta">
          <span>{t("setupStep", { n: index + 1, total: STEPS.length })}</span>
          <button type="button" className="setup-skip" onClick={() => onFinish(false)}>{t("setupSkip")}</button>
        </div>
      </div>

      <Glass className="panel setup-card" variant={S.glassVariant}>
        <div className="setup-step" key={step}>
          {step === "lang" && (
            <>
              <h2 className="setup-title">{t("sLangT")}</h2>
              <p className="setup-sub">{t("sLangX")}</p>
              <div className="lang-list">
                {LANGS.map((l) => (
                  <Button key={l.code} variant={S.lang === l.code ? "filled" : undefined}
                    aria-pressed={S.lang === l.code} onClick={() => update({ lang: l.code })}>
                    {l.name}
                  </Button>
                ))}
              </div>
            </>
          )}

          {step === "account" && (
            <>
              <h2 className="setup-title">{account ? t("sAccSigned", { name: account.name }) : t("sAccT")}</h2>
              <p className="setup-sub">{t("sAccX")}</p>
              {!account && <div ref={gsiRef} className="gsi-wrap" />}
            </>
          )}

          {step === "buddy" && (
            <>
              <h2 className="setup-title">{t("sBuddyT")}</h2>
              <p className="setup-sub">{t("sBuddyX")}</p>
              <div className="buddy-picker" role="radiogroup" aria-label={t("buddyLabel")}>
                {BUDDIES.map((b) => {
                  const on = S.buddy === b.id;
                  return (
                    <button key={b.id} type="button" role="radio" aria-checked={on}
                      className={"buddy-card" + (on ? " on" : "")} onClick={() => update({ buddy: b.id })}>
                      <span className="buddy-preview" style={{ backgroundImage: `url(${b.src})`, backgroundSize: b.size, "--y": `${b.idle.y}px`, "--n": b.idle.n, "--dur": b.idle.dur }} />
                      <span className="buddy-name">{b.label}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === "look" && (
            <>
              <h2 className="setup-title">{t("sLookT")}</h2>
              <p className="setup-sub">{t("sLookX")}</p>
              <div className="palette" role="group" aria-label={t("bgColor")}>
                {PALETTES.map((p, i) => (
                  <button key={i} type="button" className="swatch" aria-label={t("colorPreset", { i: i + 1 })}
                    aria-pressed={S.palette === i}
                    style={{ background: `linear-gradient(135deg, ${p[1]}, ${p[2]})` }}
                    onClick={() => update({ palette: i })} />
                ))}
              </div>
            </>
          )}

          {step === "size" && (
            <>
              <h2 className="setup-title">{t("sSizeT")}</h2>
              <p className="setup-sub">{t("sSizeX")}</p>
              <label className="field">{t("sizeLabel")}
                <Slider aria-label={t("sizeLabel")} min={0.8} max={1.3} step={0.05} value={S.uiSize ?? 1} onValueChange={(v) => update({ uiSize: v })} style={{ width: 220 }} />
              </label>
            </>
          )}

          {step === "timer" && (
            <>
              <h2 className="setup-title">{t("sTimerT")}</h2>
              <p className="setup-sub">{t("sTimerX")}</p>
              <label className="field">{t("sSessionLbl")}
                <input type="number" min={1} max={240} value={session}
                  onChange={(e) => {
                    const v = Math.min(240, Math.max(1, Math.round(Number(e.target.value)) || 1));
                    const presets = [...S.presets];
                    presets[S.selected] = v;
                    update({ presets });
                  }} />
              </label>
              <label className="field">{t("sBreakLbl")}
                <input type="number" min={0} max={60} value={S.breakMin}
                  onChange={(e) => update({ breakMin: Math.max(0, Math.min(60, Number(e.target.value) || 0)) })} />
              </label>
            </>
          )}

          {step === "tutor" && (
            <>
              <h2 className="setup-title">{t("sTutorT")}</h2>
              <p className="setup-sub">{t("sTutorX")}</p>
              <label className="field">{t("tutorLabel")}
                <input type="number" min={1} max={500} value={S.tutorLimit}
                  onChange={(e) => update({ tutorLimit: Math.max(1, Math.min(500, Number(e.target.value) || 1)) })} />
              </label>
            </>
          )}

          {step === "notif" && (
            <>
              <h2 className="setup-title">{t("sNotifT")}</h2>
              <p className="setup-sub">{t("sNotifX")}</p>
              <label className="field">{t("vibrate")}
                <Switch aria-label={t("vibrate")} checked={S.vibrate} onCheckedChange={(v) => update({ vibrate: v })} />
              </label>
              <div className="row"><Button onClick={askNotifications}>{t("allowNotif")}</Button></div>
              {notifState && <p className="muted">{notifState}</p>}
            </>
          )}

          {step === "cal" && (
            <>
              <h2 className="setup-title">{t("sCalT")}</h2>
              <p className="setup-sub">{t("sCalX")}</p>
              <label className="field">{t("useCal")}
                <Switch aria-label={t("useCal")} checked={S.useCal} onCheckedChange={(v) => update({ useCal: v })} />
              </label>
            </>
          )}

          {step === "done" && (
            <>
              <h2 className="setup-title">{t("sDoneT")}</h2>
              <p className="setup-sub">{t("sDoneX")}</p>
            </>
          )}
        </div>
      </Glass>

      <div className="setup-nav">
        {index > 0 ? <Button onClick={back}>{t("setupBack")}</Button> : <span />}
        {step === "done"
          ? <Button variant="filled" onClick={() => onFinish(true)}>{t("setupStart")}</Button>
          : <Button variant="filled" onClick={next}>{t("setupNext")}</Button>}
      </div>
    </div>
  );
}
