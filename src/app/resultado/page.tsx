"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { compareSurveyResults, getDimensionLabel } from "@/lib/scoring";
import { getLastSubmission, getSubmissions } from "@/lib/storage";
import type { SurveyResult } from "@/lib/types";

type ResultItem = {
  id: string;
  createdAt: string;
  ministryName: string;
  participant: string;
  role: "admin" | "leader" | "member";
  result: SurveyResult;
  syncStatus: "synced" | "pending";
};

export default function ResultadoPage() {
  const [history, setHistory] = useState<ResultItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [compareWithId, setCompareWithId] = useState<string>("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadResults = async (dateFilter?: { startDate?: string; endDate?: string }) => {
      setIsLoading(true);
      setError("");

      try {
        const params = new URLSearchParams();
        if (dateFilter?.startDate) params.set("startDate", dateFilter.startDate);
        if (dateFilter?.endDate) params.set("endDate", dateFilter.endDate);

        const query = params.toString();
        const endpoint = query ? `/api/results/me?${query}` : "/api/results/me";

        const response = await fetch(endpoint, { cache: "no-store" });
        const body = (await response.json()) as {
          ok: boolean;
          message?: string;
          history?: ResultItem[];
          latest?: ResultItem | null;
        };

        if (!response.ok || !body.ok || !body.history) {
          throw new Error(body.message ?? "No fue posible cargar historial de resultados.");
        }

        setHistory(body.history);
        setSelectedId(body.latest?.id ?? body.history[0]?.id ?? "");
        setCompareWithId("");
      } catch (apiError) {
        const localLatest = getLastSubmission();
        const localHistory = getSubmissions().map((item) => ({
          id: item.id,
          createdAt: item.createdAt,
          ministryName: item.ministryName,
          participant: item.participant,
          role: item.role,
          result: item.result,
          syncStatus: item.syncStatus,
        }));

        if (localHistory.length) {
          setHistory(localHistory);
          setSelectedId(localLatest?.id ?? localHistory[0].id);
          setCompareWithId("");
          setError(
            apiError instanceof Error
              ? `${apiError.message} Mostrando historial local.`
              : "Mostrando historial local.",
          );
        } else {
          setError(
            apiError instanceof Error
              ? apiError.message
              : "No fue posible cargar resultados.",
          );
        }
      } finally {
        setIsLoading(false);
      }
  };

  useEffect(() => {
    void loadResults();
  }, []);

  const submission = useMemo(
    () => history.find((item) => item.id === selectedId) ?? history[0] ?? null,
    [history, selectedId],
  );

  const baseline = useMemo(
    () => history.find((item) => item.id === compareWithId) ?? null,
    [compareWithId, history],
  );

  const comparison = useMemo(() => {
    if (!submission || !baseline) return null;
    return compareSurveyResults(submission.result, baseline.result);
  }, [baseline, submission]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <AppHeader />
        <main className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
          <section className="rounded-3xl border border-slate-200 bg-white p-8 text-center">
            <h1 className="text-2xl font-black text-slate-900">Cargando resultados...</h1>
          </section>
        </main>
      </div>
    );
  }

  if (!submission) {
    return (
      <div className="min-h-screen bg-slate-50">
        <AppHeader />
        <main className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
          <section className="rounded-3xl border border-slate-200 bg-white p-8 text-center">
            <h1 className="text-2xl font-black text-slate-900">Aun no hay resultados</h1>
            <p className="mt-3 text-sm text-slate-600">
              {error || "Completa primero el instrumento para ver tu retroalimentacion."}
            </p>
            <Link
              href="/encuesta"
              className="mt-5 inline-flex rounded-full bg-slate-900 px-5 py-2 text-sm font-bold text-white"
            >
              Ir a encuesta
            </Link>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <AppHeader />
      <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-3xl font-black text-slate-900">Resultado del Diagnostico</h1>
          <p className="mt-2 text-sm text-slate-600">
            Participante: {submission.participant} · Ministerio: {submission.ministryName}
          </p>
          {error && (
            <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900">
              {error}
            </p>
          )}

          {history.length > 1 && (
            <label className="mt-4 block">
              <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Historial de respuestas
              </span>
              <select
                value={submission.id}
                onChange={(event) => setSelectedId(event.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {history.map((item) => (
                  <option key={item.id} value={item.id}>
                    {new Date(item.createdAt).toLocaleString()} · {item.result.totalScore}/
                    {item.result.totalMax}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Filtro desde
              </span>
              <input
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Filtro hasta
              </span>
              <input
                type="date"
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </label>
          </div>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => void loadResults({ startDate, endDate })}
              className="rounded-full bg-slate-900 px-4 py-2 text-sm font-bold text-white"
            >
              Aplicar periodo
            </button>
            <button
              type="button"
              onClick={() => {
                setStartDate("");
                setEndDate("");
                void loadResults();
              }}
              className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700"
            >
              Limpiar filtros
            </button>
          </div>

          <p className="mt-2 inline-flex rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
            <span
              className={`rounded-full px-3 py-1 ${
                submission.syncStatus === "synced" ? "bg-emerald-600" : "bg-amber-600"
              }`}
            >
              {submission.syncStatus === "synced"
                ? "Sincronizado"
                : "Pendiente de sincronizacion"}
            </span>
          </p>

          <div className="mt-6 rounded-2xl bg-slate-900 px-4 py-4 text-white">
            <p className="text-xs font-bold uppercase tracking-widest text-cyan-300">Puntaje Global</p>
            <p className="mt-1 text-3xl font-black">
              {submission.result.totalScore}/{submission.result.totalMax}
            </p>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {submission.result.dimensions.map((item) => (
              <article key={item.dimension} className="rounded-2xl border border-slate-200 p-4">
                <h2 className="text-lg font-extrabold text-slate-900">
                  {getDimensionLabel(item.dimension)}
                </h2>
                <p className="mt-1 text-sm font-bold text-slate-700">
                  {item.score}/{item.maxScore} · {item.level}
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-600">{item.message}</p>
              </article>
            ))}
          </div>

          {history.length > 1 && (
            <section className="mt-8 rounded-2xl border border-slate-200 p-4">
              <h2 className="text-lg font-extrabold text-slate-900">Comparacion entre intentos</h2>
              <p className="mt-1 text-sm text-slate-600">
                Compara el intento actual con uno anterior del mismo usuario.
              </p>

              <label className="mt-3 block">
                <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Comparar contra
                </span>
                <select
                  value={compareWithId}
                  onChange={(event) => setCompareWithId(event.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Selecciona un intento previo</option>
                  {history
                    .filter((item) => item.id !== submission.id)
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {new Date(item.createdAt).toLocaleString()} · {item.result.totalScore}/
                        {item.result.totalMax}
                      </option>
                    ))}
                </select>
              </label>

              {comparison && baseline && (
                <div className="mt-4 space-y-3">
                  <article className="rounded-xl bg-slate-900 px-4 py-3 text-white">
                    <p className="text-xs font-bold uppercase tracking-wide text-cyan-300">
                      Delta total vs {new Date(baseline.createdAt).toLocaleDateString()}
                    </p>
                    <p className="mt-1 text-2xl font-black">
                      {comparison.totalDelta > 0 ? "+" : ""}
                      {comparison.totalDelta}
                    </p>
                  </article>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {submission.result.dimensions.map((dimension) => {
                      const delta = comparison.dimensionDelta[dimension.dimension];
                      return (
                        <article
                          key={dimension.dimension}
                          className="rounded-xl border border-slate-200 px-3 py-2"
                        >
                          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                            {getDimensionLabel(dimension.dimension)}
                          </p>
                          <p className="mt-1 text-lg font-black text-slate-900">
                            {delta > 0 ? "+" : ""}
                            {delta}
                          </p>
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/encuesta"
              className="inline-flex items-center justify-center rounded-full border border-slate-300 px-5 py-2 text-sm font-bold text-slate-700"
            >
              Realizar otra respuesta
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-full bg-cyan-700 px-5 py-2 text-sm font-bold text-white"
            >
              Volver al inicio
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
