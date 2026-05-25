"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo } from "react";
import { CheckCircle2, ShieldCheck, Users, TrendingUp } from "lucide-react";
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
  const ctaLabel = session ? "Entrar a mi espacio" : "Iniciar sesión";

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background">
      <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-sky-300/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 right-[-40px] h-80 w-80 rounded-full bg-emerald-200/35 blur-3xl" />
      <main className="relative mx-auto flex w-full max-w-screen-xl flex-1 flex-col px-4 py-10 sm:px-6 lg:py-14">
        <section className="grid gap-8 rounded-3xl border border-border bg-card/90 p-4 sm:p-6 md:p-8 shadow-xl shadow-primary/10 lg:grid-cols-2 lg:items-center">
          <div>
            <div className="mb-4 flex max-w-full items-center gap-3 overflow-hidden">
              <Image
                src="/fe-chile-logo.png"
                alt="Fe Chile"
                width={56}
                height={56}
                className="rounded-full border border-primary/30 bg-white p-1"
                priority
              />
              <Badge className="max-w-[calc(100%-4rem)] break-words whitespace-normal rounded-full bg-primary/15 px-3 py-1 text-xs font-extrabold uppercase tracking-[0.18em] text-primary hover:bg-primary/15">
                Plataforma de Exploración de Ministerios de Apoyo
              </Badge>
            </div>
            <h1 className="w-full text-3xl font-black leading-tight tracking-tight text-foreground sm:text-5xl">
              Tu ministerio merece una mirada clara para crecer con propósito.
            </h1>
            <p className="mt-5 w-full min-w-0 text-base leading-7 text-muted-foreground sm:text-lg">
              Esta aplicación te acompañará en un proceso guiado para identificar fortalezas,
              oportunidades y pasos concretos de mejora. Tu participación ayuda a construir una
              visión compartida, cuidada y trazable en el tiempo.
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
              <Button asChild variant="outline" className="rounded-full px-6 py-3 text-sm font-extrabold uppercase tracking-wider bg-card hover:bg-muted">
                <Link href="/publico">Formularios</Link>
              </Button>
            </div>
          </div>

          <div className="grid gap-3">
            {[
              {
                icon: TrendingUp,
                text: "Proceso guiado, claro y fácil de completar",
              },
              {
                icon: CheckCircle2,
                text: "Resultados para ver fortalezas y áreas de crecimiento",
              },
              {
                icon: ShieldCheck,
                text: "Privacidad cuidada para cada ministerio",
              },
              {
                icon: Users,
                text: "Acompañamiento para tomar mejores decisiones en equipo",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Card
                  key={item.text}
                  className="rounded-2xl border-border bg-card py-4 text-sm font-semibold text-foreground shadow-sm"
                >
                  <CardContent className="pt-0">
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4 text-primary" />
                      <span>{item.text}</span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}

            <Card className="rounded-2xl border-emerald-200 bg-emerald-50 py-4 text-sm text-emerald-900">
              <CardContent className="pt-0">
              <p className="font-extrabold">Confidencialidad y confianza</p>
              <p className="mt-1">
                Tu información se maneja con responsabilidad para proteger a cada persona y a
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
