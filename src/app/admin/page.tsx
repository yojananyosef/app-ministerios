"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import {
  DimensionBars,
  MinistryDistributionChart,
  RecentTrendChart,
} from "@/components/dashboard-charts";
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

type MinistryAccess = {
  id: string;
  name: string;
  username: string;
  leaderDetailedEnabled: boolean;
};

export default function AdminPage() {
  const router = useRouter();
  const { session, isLoading } = useServerSession();
  const [rows, setRows] = useState<DashboardRow[]>([]);
  const [ministriesAccess, setMinistriesAccess] = useState<MinistryAccess[]>([]);
  const [isUpdatingAccess, setIsUpdatingAccess] = useState<string | null>(null);
  const [summary, setSummary] = useState<Summary>({
    totalResponses: 0,
    avgGlobal: 0,
    activeMinistries: 0,
  });
  const [loadError, setLoadError] = useState("");
  const [selectedMinistryId, setSelectedMinistryId] = useState<string>("all");
  const [dataConnection, setDataConnection] = useState<"connected" | "not-configured" | "error">(
    "connected",
  );

  useEffect(() => {
    if (isLoading) return;
    if (!session) {
      router.replace("/acceso");
      return;
    }
    if (session.role !== "admin") {
      router.replace("/encuesta");
    }
  }, [isLoading, router, session]);

  useEffect(() => {
    if (isLoading || !session || session.role !== "admin") return;

    const loadDashboard = async () => {
      setLoadError("");
      try {
        const response = await fetch("/api/dashboard/summary", { cache: "no-store" });
        const body = (await response.json()) as {
          ok: boolean;
          message?: string;
          summary?: Summary;
          rows?: DashboardRow[];
        };

        if (!response.ok || !body.ok || !body.summary || !body.rows) {
          throw new Error(body.message ?? "No fue posible cargar dashboard.");
        }

        setSummary(body.summary);
        setRows(body.rows);
        setDataConnection("connected");
      } catch (error) {
        const message = error instanceof Error ? error.message : "Error al cargar dashboard.";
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

  const ministryDistribution = useMemo(() => {
    const grouped = rows.reduce<Record<string, number>>((acc, row) => {
      const key = row.ministryName || "Ministerio sin nombre";
      acc[key] = (acc[key] ?? 0) + 1;
      return acc;
    }, {});

    return Object.entries(grouped).map(([ministryName, total]) => ({
      ministryName,
      total,
    }));
  }, [rows]);

  const ministryOptions = useMemo(() => {
    const fromAccess = ministriesAccess.map((item) => ({ id: item.id, name: item.name }));
    const fromRows = rows.reduce<Array<{ id: string; name: string }>>((acc, row) => {
      if (!acc.some((item) => item.id === row.ministryId)) {
        acc.push({ id: row.ministryId, name: row.ministryName });
      }
      return acc;
    }, []);

    if (fromAccess.length) return fromAccess;
    return fromRows;
  }, [ministriesAccess, rows]);

  const filteredRows = useMemo(() => {
    if (selectedMinistryId === "all") return rows;
    return rows.filter((row) => row.ministryId === selectedMinistryId);
  }, [rows, selectedMinistryId]);

  const filteredSummary = useMemo(() => {
    const totalResponses = filteredRows.length;
    const avgGlobal = totalResponses
      ? Math.round(filteredRows.reduce((sum, item) => sum + item.totalScore, 0) / totalResponses)
      : 0;
    const activeMinistries = new Set(filteredRows.map((row) => row.ministryId)).size;

    const dimensionTotals = filteredRows.reduce(
      (acc, row) => {
        acc.ministerio += row.dimensionScores.ministerio ?? 0;
        acc.mision += row.dimensionScores.mision ?? 0;
        acc.gestion += row.dimensionScores.gestion ?? 0;
        acc.espiritualidad += row.dimensionScores.espiritualidad ?? 0;
        return acc;
      },
      { ministerio: 0, mision: 0, gestion: 0, espiritualidad: 0 },
    );

    return {
      totalResponses,
      avgGlobal,
      activeMinistries,
      dimensionAverages: {
        ministerio: totalResponses ? Math.round(dimensionTotals.ministerio / totalResponses) : 0,
        mision: totalResponses ? Math.round(dimensionTotals.mision / totalResponses) : 0,
        gestion: totalResponses ? Math.round(dimensionTotals.gestion / totalResponses) : 0,
        espiritualidad: totalResponses
          ? Math.round(dimensionTotals.espiritualidad / totalResponses)
          : 0,
      },
    };
  }, [filteredRows]);

  const recentTrend = useMemo(() => {
    return [...filteredRows]
      .slice(0, 12)
      .reverse()
      .map((item) => ({
        label: new Date(item.createdAt).toLocaleDateString(),
        score: item.totalScore,
      }));
  }, [filteredRows]);

  useEffect(() => {
    if (isLoading || !session || session.role !== "admin") return;

    const loadAccess = async () => {
      try {
        const response = await fetch("/api/admin/ministries-access", { cache: "no-store" });
        const body = (await response.json()) as {
          ok: boolean;
          message?: string;
          ministries?: MinistryAccess[];
        };

        if (!response.ok || !body.ok || !body.ministries) {
          throw new Error(body.message ?? "No fue posible cargar permisos de ministerios.");
        }

        setMinistriesAccess(body.ministries);
      } catch (error) {
        setLoadError(error instanceof Error ? error.message : "Error al cargar permisos.");
      }
    };

    void loadAccess();
  }, [isLoading, session]);

  const toggleLeaderDetail = async (ministryId: string, currentValue: boolean) => {
    setIsUpdatingAccess(ministryId);
    try {
      const response = await fetch("/api/admin/ministries-access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ministryId,
          leaderDetailedEnabled: !currentValue,
        }),
      });

      const body = (await response.json().catch(() => null)) as
        | { ok: true }
        | { ok: false; message?: string }
        | null;

      if (!response.ok || !body || !body.ok) {
        throw new Error((body as { message?: string } | null)?.message ?? "No se pudo actualizar.");
      }

      setMinistriesAccess((prev) =>
        prev.map((item) =>
          item.id === ministryId
            ? { ...item, leaderDetailedEnabled: !currentValue }
            : item,
        ),
      );
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Error al actualizar permisos.");
    } finally {
      setIsUpdatingAccess(null);
    }
  };

  const exportCsv = async () => {
    try {
      const response = await fetch("/api/admin/export?format=csv");
      if (!response.ok) throw new Error("Export backend no disponible");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "resultados_ministerios.csv";
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "No se pudo exportar CSV.");
    }
  };

  const exportXlsx = async () => {
    try {
      const response = await fetch("/api/admin/export?format=xlsx");
      if (!response.ok) throw new Error("Export backend no disponible");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "resultados_ministerios.xlsx";
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "No se pudo exportar XLSX.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <AppHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-3xl font-black text-slate-900">Dashboard Administrador</h1>
          <p className="mt-2 text-sm text-slate-600">
            Vision general de avances, participacion y resultados por ministerio.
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

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <article className="rounded-2xl bg-slate-900 p-4 text-white">
              <p className="text-xs font-bold uppercase tracking-wider text-cyan-300">Respuestas</p>
              <p className="mt-2 text-3xl font-black">{filteredSummary.totalResponses}</p>
            </article>
            <article className="rounded-2xl bg-emerald-100 p-4 text-emerald-900">
              <p className="text-xs font-bold uppercase tracking-wider">Promedio global</p>
              <p className="mt-2 text-3xl font-black">{filteredSummary.avgGlobal}</p>
            </article>
            <article className="rounded-2xl bg-amber-100 p-4 text-amber-900">
              <p className="text-xs font-bold uppercase tracking-wider">Ministerios activos</p>
              <p className="mt-2 text-3xl font-black">{filteredSummary.activeMinistries}</p>
            </article>
          </div>

          <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Filtro de ministerio
            </label>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
              <select
                value={selectedMinistryId}
                onChange={(event) => setSelectedMinistryId(event.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 sm:max-w-sm"
              >
                <option value="all">Todos los ministerios</option>
                {ministryOptions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
              <p className="text-sm text-slate-600">
                {selectedMinistryId === "all"
                  ? "Mostrando panorama general de todos los ministerios."
                  : "Mostrando detalle del ministerio seleccionado."}
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-1">
              <DimensionBars
                values={
                  filteredSummary.dimensionAverages ?? {
                    ministerio: 0,
                    mision: 0,
                    gestion: 0,
                    espiritualidad: 0,
                  }
                }
              />
            </div>
            <div className="lg:col-span-1">
              <MinistryDistributionChart
                items={
                  selectedMinistryId === "all"
                    ? ministryDistribution
                    : ministryDistribution.filter(
                        (item) =>
                          item.ministryName ===
                          ministryOptions.find((option) => option.id === selectedMinistryId)?.name,
                      )
                }
              />
            </div>
            <div className="lg:col-span-1">
              <RecentTrendChart points={recentTrend} maxScore={96} />
            </div>
          </div>

          {loadError && (
            <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700">
              {loadError}
            </p>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={exportCsv}
              className="rounded-full bg-slate-900 px-5 py-2 text-sm font-bold text-white"
            >
              Exportar CSV
            </button>
            <button
              type="button"
              onClick={exportXlsx}
              className="rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-bold text-slate-800"
            >
              Exportar XLSX
            </button>
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3">Fecha</th>
                  <th className="py-2 pr-3">Ministerio</th>
                  <th className="py-2 pr-3">Participante</th>
                  <th className="py-2 pr-3">Sync</th>
                  <th className="py-2 pr-3">Min</th>
                  <th className="py-2 pr-3">Mis</th>
                  <th className="py-2 pr-3">Ges</th>
                  <th className="py-2 pr-3">Esp</th>
                  <th className="py-2 pr-3">Total</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((item) => (
                  <tr key={item.id} className="border-b border-slate-100">
                    <td className="py-2 pr-3">{new Date(item.createdAt).toLocaleString()}</td>
                    <td className="py-2 pr-3">{item.ministryName}</td>
                    <td className="py-2 pr-3">{item.participant}</td>
                    <td className="py-2 pr-3">
                      <span className="rounded-full bg-emerald-100 px-2 py-1 text-xs font-bold text-emerald-800">
                        DB
                      </span>
                    </td>
                    <td className="py-2 pr-3 font-semibold text-slate-700">
                      {item.dimensionScores.ministerio ?? 0}
                    </td>
                    <td className="py-2 pr-3 font-semibold text-slate-700">
                      {item.dimensionScores.mision ?? 0}
                    </td>
                    <td className="py-2 pr-3 font-semibold text-slate-700">
                      {item.dimensionScores.gestion ?? 0}
                    </td>
                    <td className="py-2 pr-3 font-semibold text-slate-700">
                      {item.dimensionScores.espiritualidad ?? 0}
                    </td>
                    <td className="py-2 pr-3 font-bold">{item.totalScore}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <section className="mt-8 rounded-2xl border border-slate-200 p-4 sm:p-5">
            <h2 className="text-lg font-extrabold text-slate-900">
              Permisos de detalle para lideres
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Como administrador de Fundacion Fe, habilitas si cada lider puede ver panel detallado de su ministerio.
            </p>

            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3">Ministerio</th>
                    <th className="py-2 pr-3">Usuario</th>
                    <th className="py-2 pr-3">Detalle lider</th>
                    <th className="py-2 pr-3">Accion</th>
                  </tr>
                </thead>
                <tbody>
                  {ministriesAccess.map((item) => (
                    <tr key={item.id} className="border-b border-slate-100">
                      <td className="py-2 pr-3 font-semibold text-slate-800">{item.name}</td>
                      <td className="py-2 pr-3 text-slate-600">{item.username}</td>
                      <td className="py-2 pr-3">
                        <span
                          className={`rounded-full px-2 py-1 text-xs font-bold ${
                            item.leaderDetailedEnabled
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-200 text-slate-700"
                          }`}
                        >
                          {item.leaderDetailedEnabled ? "Habilitado" : "General"}
                        </span>
                      </td>
                      <td className="py-2 pr-3">
                        <button
                          type="button"
                          disabled={isUpdatingAccess === item.id}
                          onClick={() =>
                            toggleLeaderDetail(item.id, item.leaderDetailedEnabled)
                          }
                          className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700"
                        >
                          {isUpdatingAccess === item.id
                            ? "Guardando..."
                            : item.leaderDetailedEnabled
                              ? "Pasar a General"
                              : "Habilitar Detalle"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </section>
      </main>
    </div>
  );
}
