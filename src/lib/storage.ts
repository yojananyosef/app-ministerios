"use client";

import type { SurveyResult, UserSession } from "@/lib/types";

const SESSION_KEY = "ministerios_session";
const SUBMISSIONS_KEY = "ministerios_submissions";
const LAST_RESULT_KEY = "ministerios_last_result";

export type StoredSubmission = {
  id: string;
  createdAt: string;
  ministryId: string;
  ministryName: string;
  role: UserSession["role"];
  participant: string;
  demographics: Record<string, string>;
  answers: Record<string, string>;
  result: SurveyResult;
  syncStatus: "synced" | "pending";
};

export function setSession(session: UserSession): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function getSession(): UserSession | null {
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as UserSession;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

export function saveSubmission(submission: StoredSubmission): void {
  const existing = getSubmissions();
  localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify([submission, ...existing]));
  localStorage.setItem(LAST_RESULT_KEY, JSON.stringify(submission));
}

export function getSubmissions(): StoredSubmission[] {
  const raw = localStorage.getItem(SUBMISSIONS_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as StoredSubmission[];
  } catch {
    return [];
  }
}

export function getLastSubmission(): StoredSubmission | null {
  const raw = localStorage.getItem(LAST_RESULT_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredSubmission;
  } catch {
    return null;
  }
}

export function getPendingSubmissions(): StoredSubmission[] {
  return getSubmissions().filter((item) => item.syncStatus === "pending");
}

export function markSubmissionAsSynced(id: string): void {
  const next = getSubmissions().map((item) =>
    item.id === id ? { ...item, syncStatus: "synced" as const } : item,
  );
  localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(next));

  const last = getLastSubmission();
  if (last?.id === id) {
    localStorage.setItem(LAST_RESULT_KEY, JSON.stringify({ ...last, syncStatus: "synced" }));
  }
}