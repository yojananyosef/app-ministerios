"use client";

import Link from "next/link";
import { useMemo } from "react";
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
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[radial-gradient(circle_at_top_left,_#dbeafe_0%,_#f8fafc_45%,_#fef9c3_100%)]">
      <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-sky-300/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 right-[-40px] h-80 w-80 rounded-full bg-emerald-200/35 blur-3xl" />
      <main className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-10 sm:px-6 lg:py-14">
        <section className="grid gap-8 rounded-3xl border border-slate-900/10 bg-white/90 p-6 shadow-xl shadow-slate-900/10 sm:p-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <p className="mb-4 inline-flex rounded-full bg-sky-100 px-3 py-1 text-xs font-extrabold uppercase tracking-[0.18em] text-sky-900">
              Plataforma de Evaluacion Ministerial
            </p>
            <h1 className="max-w-xl text-4xl font-black leading-tight tracking-tight text-slate-900 sm:text-5xl">
              Tu ministerio merece una mirada clara para crecer con proposito.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-slate-700 sm:text-lg">
              Esta aplicacion te acompana en un proceso guiado para identificar fortalezas,
              oportunidades y pasos concretos de mejora. Tu participacion ayuda a construir una
              vision compartida, cuidada y trazable en el tiempo.
            </p>
            <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-bold text-slate-800">Antes de comenzar</p>
              <p className="mt-1 text-sm text-slate-600">
                Ingresa con tu cuenta del ministerio para continuar tu proceso y ver tus
                resultados.
              </p>
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                href={ctaHref}
                className="inline-flex items-center justify-center rounded-full bg-slate-900 px-6 py-3 text-sm font-extrabold uppercase tracking-wider text-white transition hover:translate-y-[-1px] hover:bg-slate-700"
              >
                {ctaLabel}
              </Link>
            </div>
          </div>

          <div className="grid gap-3">
            {[
              "Proceso guiado, claro y facil de completar",
              "Resultados para ver fortalezas y areas de crecimiento",
              "Privacidad cuidada para cada ministerio",
              "Acompanamiento para tomar mejores decisiones en equipo",
            ].map((item) => (
              <div
                key={item}
                className="rounded-2xl border border-slate-200 bg-white p-4 text-sm font-semibold text-slate-700 shadow-sm"
              >
                {item}
              </div>
            ))}

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <p className="font-extrabold">Confidencialidad y confianza</p>
              <p className="mt-1">
                Tu informacion se maneja con responsabilidad para proteger a cada persona y a
                cada ministerio.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
