"use client";

import { useEffect, useState } from "react";

export default function LoadingScreen() {
  const [leaving, setLeaving] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const leaveAfter = reducedMotion ? 150 : 2600;
    const removeAfter = reducedMotion ? 250 : 3200;
    const leaveTimer = window.setTimeout(() => setLeaving(true), leaveAfter);
    const removeTimer = window.setTimeout(() => setVisible(false), removeAfter);

    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(removeTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`xp-loading${leaving ? " xp-loading--leaving" : ""}`}
      role="status"
      aria-live="polite"
      aria-label="Carregando sua vitrine"
    >
      <div className="xp-loading__window" aria-hidden="true">
        <div className="xp-loading__logo">
          <p className="xp-loading__microsoft">Microsoft</p>
          <p className="xp-loading__windows">Windows<span>XP</span></p>
          <p className="xp-loading__edition">Professional</p>
        </div>
        <div className="xp-loading__track">
          <span />
          <span />
          <span />
        </div>
      </div>
    </div>
  );
}
