"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="mx-auto w-full max-w-xl px-4 py-8 sm:px-6">
        <Card className="border-border/80 shadow-lg shadow-primary/5">
          <CardHeader>
            <CardTitle className="text-3xl font-black">Acceso por Ministerio</CardTitle>
            <CardDescription>
              Ingresa con los datos entregados a tu ministerio.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form className="space-y-4" onSubmit={handleSubmit}>
            {step === "account" ? (
              <>
                <div className="grid gap-2">
                  <Label htmlFor="username">Usuario</Label>
                  <Input
                    id="username"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    placeholder="Ej: manosalaobra, aproas, fundacionfe"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="main-password">Contrasena principal</Label>
                  <Input
                    id="main-password"
                    type="password"
                    value={accountPassword}
                    onChange={(event) => setAccountPassword(event.target.value)}
                    placeholder="Ingresa tu contrasena"
                  />
                </div>
              </>
            ) : (
              <>
                <div className="rounded-xl border border-primary/20 bg-primary/10 px-3 py-2 text-sm font-semibold text-primary">
                  Ministerio autenticado: {ministryName}
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="access-role">Categoria de acceso</Label>
                  <Select
                    value={role}
                    onValueChange={(value) => setRole(value as Role)}
                  >
                    <SelectTrigger id="access-role" className="w-full">
                      <SelectValue placeholder="Selecciona categoria" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="member">Miembro</SelectItem>
                      <SelectItem value="leader">Lider</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {role === "leader" && (
                  <div className="grid gap-2">
                    <Label htmlFor="leader-pin">Clave de lider</Label>
                    <Input
                      id="leader-pin"
                      type="password"
                      value={leaderPassword}
                      onChange={(event) => setLeaderPassword(event.target.value)}
                      placeholder="Activa rol lider con tu PIN"
                    />
                  </div>
                )}
              </>
            )}

            <div className="grid gap-2">
              <Label htmlFor="display-name">Nombre</Label>
              <Input
                id="display-name"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                disabled={step === "role"}
                placeholder="Ej: Maria Gonzalez"
              />
            </div>

            <p className="mt-1 block text-xs text-muted-foreground">{helpText}</p>

            {error && (
              <p className="rounded-xl border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive">
                {error}
              </p>
            )}

            <Button
              type="submit"
              disabled={
                isSubmitting ||
                (step === "account" && (!username || !accountPassword || !displayName)) ||
                (step === "role" && role === "leader" && !leaderPassword)
              }
              className="w-full"
            >
              {isSubmitting
                ? "Ingresando..."
                : step === "account"
                  ? "Continuar"
                  : "Activar acceso"}
            </Button>

            {step === "role" && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setStep("account");
                  setRole("member");
                  setLeaderPassword("");
                  setPreAuthToken("");
                  setError("");
                }}
                className="w-full"
              >
                Volver al login principal
              </Button>
            )}
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
