"use client";

import { useEffect, useRef } from "react";

export default function VisitTracker() {
  const requestStarted = useRef(false);

  useEffect(() => {
    if (requestStarted.current) return;
    requestStarted.current = true;

    void fetch("/api/visits", { method: "POST", keepalive: true })
      .then(async (response) => {
        const result = await response.json() as { recorded?: boolean; error?: string };
        if (!response.ok) {
          console.error("Falha ao registrar visita:", result.error ?? `HTTP ${response.status}`);
        } else if (!result.recorded) {
          console.info("Visita já registrada hoje para este navegador.");
        }
      })
      .catch((error: unknown) => {
        console.error("Falha ao enviar registro de visita:", error);
      });
  }, []);

  return null;
}
