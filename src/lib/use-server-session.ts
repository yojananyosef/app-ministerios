"use client";

import { useEffect, useState } from "react";
import type { UserSession } from "@/lib/types";

type SessionState = {
  isLoading: boolean;
  session: UserSession | null;
};

export function useServerSession(): SessionState {
  const [state, setState] = useState<SessionState>({
    isLoading: true,
    session: null,
  });

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        const response = await fetch("/api/auth/session", {
          cache: "no-store",
          credentials: "include",
        });
        if (!mounted) return;

        if (!response.ok) {
          setState({ isLoading: false, session: null });
          return;
        }

        const body = (await response.json()) as {
          ok: boolean;
          session?: UserSession;
        };

        setState({
          isLoading: false,
          session: body.ok ? (body.session ?? null) : null,
        });
      } catch {
        if (!mounted) return;
        setState({ isLoading: false, session: null });
      }
    };

    void load();

    return () => {
      mounted = false;
    };
  }, []);

  return state;
}
