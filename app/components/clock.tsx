"use client";

import { useEffect, useState } from "react";

export default function Clock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const updateTime = () => setNow(new Date());
    updateTime();
    const intervalId = window.setInterval(updateTime, 1000);

    return () => window.clearInterval(intervalId);
  }, []);

  const values = now
    ? [now.getHours(), now.getMinutes(), now.getSeconds()].map((value) =>
        String(value).padStart(2, "0"),
      )
    : ["--", "--", "--"];
  const labels = ["Horas", "Minutos", "Segundos"];
  const spokenTime = values.join(":");

  return (
    <div aria-label={`Horário local: ${spokenTime}`} className="site-clock" role="timer">
      {values.map((value, index) => (
        <div className="site-clock__unit" key={labels[index]}>
          <span className="site-clock__value">{value}</span>
          <span className="site-clock__label">{labels[index]}</span>
        </div>
      ))}
    </div>
  );
}
