"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { DimensionBars, RecentTrendChart } from "@/components/dashboard-charts";
import { useServerSession } from "@/lib/use-server-session";

type DashboardRow = {
  id: string;
  createdAt: string;
  ministryId: string;
  ministryName: string;
  participant: string;
  role: "admin" | "leader" | "member";
  totalScore: number;
  totalMax: number;
  dimensionScores: Record<string, number>;
};

type Summary = {
  totalResponses: number;
  avgGlobal: number;
  activeMinistries: number;
  dimensionAverages?: {
    ministerio: number;
    mision: number;
    gestion: number;
    espiritualidad: number;
  };
};

type Permissions = {
  detailedView: boolean;
};

export default function LiderPage() {
  const router = useRouter();
  const { session, isLoading } = useServerSession();
  const [rows, setRows] = useState<DashboardRow[]>([]);
  const [summary, setSummary] = useState<Summary>({
    totalResponses: 0,
    avgGlobal: 0,
    activeMinistries: 0,
  });
  const [permissions, setPermissions] = useState<Permissions>({ detailedView: false });
  const [loadError, setLoadError] = useState("");
  const [dataConnection, setDataConnection] = useState<"connected" | "not-configured" | "error">(
    "connected",
  );

  useEffect(() => {
    if (isLoading) return;
    if (!session) {
      router.replace("/acceso");
      return;
    }
    if (session.role !== "leader") {
      router.replace("/encuesta");
    }
  }, [isLoading, router, session]);

  useEffect(() => {
    if (isLoading || !session || session.role !== "leader") return;

    const loadDashboard = async () => {
      setLoadError("");
      try {
        const response = await fetch("/api/dashboard/summary", { cache: "no-store" });
        const body = (await response.json()) as {
          ok: boolean;
          message?: string;
          summary?: Summary;
          rows?: DashboardRow[];
          permissions?: Permissions;
        };

        if (!response.ok || !body.ok || !body.summary || !body.rows || !body.permissions) {
          throw new Error(body.message ?? "No fue posible cargar panel de lider.");
        }

        setSummary(body.summary);
        setRows(body.rows);
        setPermissions(body.permissions);
        setDataConnection("connected");
      } catch (error) {
        const message = error instanceof Error ? error.message : "Error al cargar panel.";
        setLoadError(message);
        if (message.toLowerCase().includes("supabase no configurado")) {
          setDataConnection("not-configured");
        } else {
          setDataConnection("error");
        }
      }
    };

    void loadDashboard();
  }, [isLoading, session]);

  const recentTrend = useMemo(() => {
    return [...rows]
      .slice(0, 12)
      .reverse()
      .map((item) => ({
        label: new Date(item.createdAt).toLocaleDateString(),
        score: item.totalScore,
      }));
  }, [rows]);

  return (
    <div className="min-h-screen bg-slate-50">
      <AppHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-3xl font-black text-slate-900">Panel de Lider</h1>
          <p className="mt-2 text-sm text-slate-600">
            Vision general del ministerio {session?.ministryName ?? "sin sesion"}.
          </p>

          <div className="mt-4">
            {dataConnection === "connected" ? (
              <span className="inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                Base central conectada
              </span>
            ) : dataConnection === "not-configured" ? (
              <span className="inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                Base central no configurada en este entorno
              </span>
            ) : (
              <span className="inline-flex rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-800">
                Problema al consultar la base central
              </span>
            )}
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <article className="rounded-2xl bg-slate-900 p-4 text-white">
              <p className="text-xs font-bold uppercase tracking-wider text-cyan-300">Respuestas del ministerio</p>
              <p className="mt-2 text-3xl font-black">{summary.totalResponses}</p>
            </article>
            <article className="rounded-2xl bg-cyan-100 p-4 text-cyan-900">
              <p className="text-xs font-bold uppercase tracking-wider">Promedio global</p>
              <p className="mt-2 text-3xl font-black">{summary.avgGlobal}</p>
            </article>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-4">
            <article className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Ministerio</p>
              <p className="mt-1 text-lg font-black text-slate-900">
                {summary.dimensionAverages?.ministerio ?? 0}/24
              </p>
            </article>
            <article className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Mision</p>
              <p className="mt-1 text-lg font-black text-slate-900">
                {summary.dimensionAverages?.mision ?? 0}/24
              </p>
            </article>
            <article className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Gestion</p>
              <p className="mt-1 text-lg font-black text-slate-900">
                {summary.dimensionAverages?.gestion ?? 0}/24
              </p>
            </article>
            <article className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Espiritualidad</p>
              <p className="mt-1 text-lg font-black text-slate-900">
                {summary.dimensionAverages?.espiritualidad ?? 0}/24
              </p>
            </article>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <DimensionBars
              values={
                summary.dimensionAverages ?? {
                  ministerio: 0,
                  mision: 0,
                  gestion: 0,
                  espiritualidad: 0,
                }
              }
            />
            <RecentTrendChart points={recentTrend} maxScore={96} />
          </div>

          {loadError && (
            <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700">
              {loadError}
            </p>
          )}

          {permissions.detailedView ? (
            <div className="mt-6 overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3">Fecha</th>
                    <th className="py-2 pr-3">Participante</th>
                    <th className="py-2 pr-3">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((item) => (
                    <tr key={item.id} className="border-b border-slate-100">
                      <td className="py-2 pr-3">{new Date(item.createdAt).toLocaleString()}</td>
                      <td className="py-2 pr-3">{item.participant}</td>
                      <td className="py-2 pr-3 font-bold">{item.totalScore}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
              El administrador no ha habilitado vista detallada para lideres en este ministerio. Solo se muestra vista general.
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
