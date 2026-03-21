"use client";

import { useEffect } from "react";
import { getPendingSubmissions, markSubmissionAsSynced } from "@/lib/storage";

async function syncPending() {
  const pending = getPendingSubmissions();
  if (!pending.length) return;

  for (const item of pending) {
    try {
      const response = await fetch("/api/survey/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ministryId: item.ministryId,
          ministryName: item.ministryName,
          role: item.role,
          participant: item.participant,
          demographics: item.demographics,
          answers: item.answers,
        }),
      });

      if (!response.ok) {
        continue;
      }

      const body = (await response.json().catch(() => null)) as
        | { ok?: boolean; persisted?: boolean }
        | null;

      if (!body?.ok || body.persisted === false) {
        continue;
      }

      markSubmissionAsSynced(item.id);
    } catch {
      // Keep item pending and retry on next connectivity change.
    }
  }
}

export function SyncAgent() {
  useEffect(() => {
    const onOnline = () => {
      void syncPending();
    };

    window.addEventListener("online", onOnline);
    void syncPending();

    return () => {
      window.removeEventListener("online", onOnline);
    };
  }, []);

  return null;
}
