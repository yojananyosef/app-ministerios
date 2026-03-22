"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useServerSession } from "@/lib/use-server-session";

function getLandingHref(role: "admin" | "leader" | "member" | undefined): string {
  if (role === "admin") return "/admin";
  if (role === "leader") return "/lider";
  if (role === "member") return "/encuesta";
  return "/acceso";
}

export default function Home() {
  const { session } = useServerSession();
  const ctaHref = useMemo(() => getLandingHref(session?.role), [session?.role]);
  const ctaLabel = session ? "Entrar a mi espacio" : "Iniciar sesion";

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background">
      <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-sky-300/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 right-[-40px] h-80 w-80 rounded-full bg-emerald-200/35 blur-3xl" />
      <main className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-10 sm:px-6 lg:py-14">
        <section className="grid gap-8 rounded-3xl border border-border bg-card/90 p-6 shadow-xl shadow-primary/10 sm:p-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <Badge className="mb-4 rounded-full bg-primary/15 px-3 py-1 text-xs font-extrabold uppercase tracking-[0.18em] text-primary hover:bg-primary/15">
              Plataforma de Evaluacion Ministerial
            </Badge>
            <h1 className="max-w-xl text-4xl font-black leading-tight tracking-tight text-foreground sm:text-5xl">
              Tu ministerio merece una mirada clara para crecer con proposito.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
              Esta aplicacion te acompana en un proceso guiado para identificar fortalezas,
              oportunidades y pasos concretos de mejora. Tu participacion ayuda a construir una
              vision compartida, cuidada y trazable en el tiempo.
            </p>
            <Card className="mt-8 border-border bg-muted/40 py-4">
              <CardContent className="pt-0">
                <p className="text-sm font-bold text-foreground">Antes de comenzar</p>
                <p className="mt-1 text-sm text-muted-foreground">
                Ingresa con tu cuenta del ministerio para continuar tu proceso y ver tus
                resultados.
                </p>
              </CardContent>
            </Card>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Button asChild className="rounded-full px-6 py-3 text-sm font-extrabold uppercase tracking-wider">
                <Link href={ctaHref}>{ctaLabel}</Link>
              </Button>
            </div>
          </div>

          <div className="grid gap-3">
            {[
              "Proceso guiado, claro y facil de completar",
              "Resultados para ver fortalezas y areas de crecimiento",
              "Privacidad cuidada para cada ministerio",
              "Acompanamiento para tomar mejores decisiones en equipo",
            ].map((item) => (
              <Card
                key={item}
                className="rounded-2xl border-border bg-card py-4 text-sm font-semibold text-foreground shadow-sm"
              >
                <CardContent className="pt-0">{item}</CardContent>
              </Card>
            ))}

            <Card className="rounded-2xl border-emerald-200 bg-emerald-50 py-4 text-sm text-emerald-900">
              <CardContent className="pt-0">
              <p className="font-extrabold">Confidencialidad y confianza</p>
              <p className="mt-1">
                Tu informacion se maneja con responsabilidad para proteger a cada persona y a
                cada ministerio.
              </p>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>
    </div>
  );
}
