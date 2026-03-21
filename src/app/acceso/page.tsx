"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { setSession } from "@/lib/storage";
import { useServerSession } from "@/lib/use-server-session";
import type { Role, UserSession } from "@/lib/types";

export default function AccesoPage() {
  const router = useRouter();
  const { session, isLoading } = useServerSession();
  const [step, setStep] = useState<"account" | "role">("account");
  const [ministryName, setMinistryName] = useState("");
  const [username, setUsername] = useState("");
  const [accountPassword, setAccountPassword] = useState("");
  const [role, setRole] = useState<Role>("member");
  const [displayName, setDisplayName] = useState("");
  const [leaderPassword, setLeaderPassword] = useState("");
  const [preAuthToken, setPreAuthToken] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const helpText = useMemo(() => {
    if (step === "account") {
      return "Usa el usuario asignado a tu ministerio. Si eres administracion general, usa fundacionfe.";
    }

    if (role === "leader") return "Ingresa la clave de lider para continuar.";
    return "Si ingresas como miembro, no necesitas una clave adicional.";
  }, [role, step]);

  useEffect(() => {
    if (isLoading || !session) return;

    if (session.role === "admin") {
      router.replace("/admin");
      return;
    }

    if (session.role === "leader") {
      router.replace("/lider");
      return;
    }

    router.replace("/encuesta");
  }, [isLoading, router, session]);

  const handleAccountStep = async () => {
    setIsSubmitting(true);
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        step: "account",
        username,
        password: accountPassword,
        displayName,
      }),
    });

    const result = (await response.json().catch(() => null)) as
      | { ok: true; stage: "done"; session: UserSession }
      | { ok: true; stage: "role-selection"; ministryName: string; preAuthToken?: string }
      | { ok: false; message?: string }
      | null;

    if (!response.ok || !result || !result.ok) {
      const message =
        result && "message" in result && typeof result.message === "string"
          ? result.message
          : "No fue posible iniciar sesion.";
      setError(message);
      setIsSubmitting(false);
      return;
    }

    if (result.stage === "done") {
      setSession(result.session);
      setIsSubmitting(false);
      window.location.assign("/admin");
      return;
    }

    setMinistryName(result.ministryName);
    setPreAuthToken(result.preAuthToken ?? "");
    setRole("member");
    setLeaderPassword("");
    setStep("role");
    setIsSubmitting(false);
  };

  const handleRoleStep = async () => {
    setIsSubmitting(true);
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        step: "role",
        role,
        leaderPassword: role === "leader" ? leaderPassword : undefined,
        preAuthToken,
      }),
    });

    const result = (await response.json().catch(() => null)) as
      | { ok: true; stage: "done"; session: UserSession }
      | { ok: false; message?: string }
      | null;

    if (!response.ok || !result || !result.ok || result.stage !== "done") {
      const message =
        result && "message" in result && typeof result.message === "string"
          ? result.message
          : "No fue posible activar rol.";
      setError(message);
      setIsSubmitting(false);
      return;
    }

    setSession(result.session);
    setIsSubmitting(false);
    window.location.assign(role === "leader" ? "/lider" : "/encuesta");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (step === "account") {
      await handleAccountStep();
      return;
    }

    await handleRoleStep();
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <AppHeader />
      <main className="mx-auto w-full max-w-xl px-4 py-8 sm:px-6">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-900/5 sm:p-8">
          <h1 className="text-3xl font-black text-slate-900">Acceso por Ministerio</h1>
          <p className="mt-2 text-sm text-slate-600">
            Ingresa con los datos entregados a tu ministerio.
          </p>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            {step === "account" ? (
              <>
                <label className="block">
                  <span className="mb-1 block text-sm font-bold text-slate-700">Usuario</span>
                  <input
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    placeholder="Ej: manosalaobra, aproas, fundacionfe"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-sm font-bold text-slate-700">Contrasena principal</span>
                  <input
                    type="password"
                    value={accountPassword}
                    onChange={(event) => setAccountPassword(event.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    placeholder="Ingresa tu contrasena"
                  />
                </label>
              </>
            ) : (
              <>
                <div className="rounded-2xl border border-cyan-200 bg-cyan-50 px-3 py-2 text-sm font-semibold text-cyan-900">
                  Ministerio autenticado: {ministryName}
                </div>

                <label className="block">
                  <span className="mb-1 block text-sm font-bold text-slate-700">Categoria de acceso</span>
                  <select
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    value={role}
                    onChange={(event) => setRole(event.target.value as Role)}
                  >
                    <option value="member">Miembro</option>
                    <option value="leader">Lider</option>
                  </select>
                </label>

                {role === "leader" && (
                  <label className="block">
                    <span className="mb-1 block text-sm font-bold text-slate-700">Clave de lider</span>
                    <input
                      type="password"
                      value={leaderPassword}
                      onChange={(event) => setLeaderPassword(event.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      placeholder="Activa rol lider con tu PIN"
                    />
                  </label>
                )}
              </>
            )}

            <label className="block">
              <span className="mb-1 block text-sm font-bold text-slate-700">Nombre</span>
              <input
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                disabled={step === "role"}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                placeholder="Ej: Maria Gonzalez"
              />
            </label>

            <p className="mt-1 block text-xs text-slate-500">{helpText}</p>

            {error && (
              <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={
                isSubmitting ||
                (step === "account" && (!username || !accountPassword || !displayName)) ||
                (step === "role" && role === "leader" && !leaderPassword)
              }
              className="w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-extrabold uppercase tracking-wide text-white transition hover:bg-slate-700"
            >
              {isSubmitting
                ? "Ingresando..."
                : step === "account"
                  ? "Continuar"
                  : "Activar acceso"}
            </button>

            {step === "role" && (
              <button
                type="button"
                onClick={() => {
                  setStep("account");
                  setRole("member");
                  setLeaderPassword("");
                  setPreAuthToken("");
                  setError("");
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-700"
              >
                Volver al login principal
              </button>
            )}
          </form>
        </section>
      </main>
    </div>
  );
}
