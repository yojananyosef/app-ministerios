"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { compareSurveyResults, getDimensionLabel } from "@/lib/scoring";
import { getLastSubmission, getSubmissions } from "@/lib/storage";
import type { SurveyResult } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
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
      <div className="min-h-screen bg-background">
        <AppHeader />
        <main className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
          <Card className="text-center">
            <CardHeader>
              <CardTitle className="text-2xl font-black">Cargando resultados...</CardTitle>
            </CardHeader>
          </Card>
        </main>
      </div>
    );
  }

  if (!submission) {
    return (
      <div className="min-h-screen bg-background">
        <AppHeader />
        <main className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
          <Card className="text-center">
            <CardHeader>
              <CardTitle className="text-2xl font-black">Aun no hay resultados</CardTitle>
              <CardDescription>
                {error || "Completa primero el instrumento para ver tu retroalimentacion."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild className="rounded-full">
                <Link href="/encuesta">Ir a encuesta</Link>
              </Button>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
        <Card className="rounded-3xl">
          <CardHeader>
            <CardTitle className="text-3xl font-black">Resultado del Diagnostico</CardTitle>
            <CardDescription>
              Participante: {submission.participant}  Ministerio: {submission.ministryName}
            </CardDescription>
            {error && (
              <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900">
                {error}
              </p>
            )}
          </CardHeader>

          <CardContent>
            {history.length > 1 && (
              <div className="mb-4">
                <p className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Historial de respuestas
                </p>
                <Select value={submission.id} onValueChange={setSelectedId}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Selecciona intento" />
                  </SelectTrigger>
                  <SelectContent>
                    {history.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {new Date(item.createdAt).toLocaleString()}  {item.result.totalScore}/
                        {item.result.totalMax}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Filtro desde
                </p>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                />
              </div>
              <div>
                <p className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Filtro hasta
                </p>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(event) => setEndDate(event.target.value)}
                />
              </div>
            </div>

            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <Button type="button" onClick={() => void loadResults({ startDate, endDate })} className="rounded-full">
                Aplicar periodo
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setStartDate("");
                  setEndDate("");
                  void loadResults();
                }}
                className="rounded-full"
              >
                Limpiar filtros
              </Button>
            </div>

            <div className="mt-3">
              <Badge
                className={
                  submission.syncStatus === "synced"
                    ? "rounded-full bg-emerald-600 text-white hover:bg-emerald-600"
                    : "rounded-full bg-amber-600 text-white hover:bg-amber-600"
                }
              >
                {submission.syncStatus === "synced"
                  ? "Sincronizado"
                  : "Pendiente de sincronizacion"}
              </Badge>
            </div>

            <Card className="mt-6 bg-primary text-primary-foreground">
              <CardContent className="py-4">
                <p className="text-xs font-bold uppercase tracking-widest text-primary-foreground/80">Puntaje Global</p>
                <p className="mt-1 text-3xl font-black">
                  {submission.result.totalScore}/{submission.result.totalMax}
                </p>
              </CardContent>
            </Card>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {submission.result.dimensions.map((item) => (
                <Card key={item.dimension}>
                  <CardHeader>
                    <CardTitle className="text-lg font-extrabold">
                      {getDimensionLabel(item.dimension)}
                    </CardTitle>
                    <CardDescription className="font-bold text-foreground">
                      {item.score}/{item.maxScore}  {item.level}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-6 text-muted-foreground">{item.message}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            {history.length > 1 && (
              <Card className="mt-8">
                <CardHeader>
                  <CardTitle className="text-lg font-extrabold">Comparacion entre intentos</CardTitle>
                  <CardDescription>
                    Compara el intento actual con uno anterior del mismo usuario.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Comparar contra
                  </p>
                  <Select value={compareWithId} onValueChange={setCompareWithId}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Selecciona un intento previo" />
                    </SelectTrigger>
                    <SelectContent>
                      {history
                        .filter((item) => item.id !== submission.id)
                        .map((item) => (
                          <SelectItem key={item.id} value={item.id}>
                            {new Date(item.createdAt).toLocaleString()}  {item.result.totalScore}/
                            {item.result.totalMax}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>

                  {comparison && baseline && (
                    <div className="mt-4 space-y-3">
                      <Card className="bg-primary text-primary-foreground">
                        <CardContent className="py-3">
                          <p className="text-xs font-bold uppercase tracking-wide text-primary-foreground/80">
                            Delta total vs {new Date(baseline.createdAt).toLocaleDateString()}
                          </p>
                          <p className="mt-1 text-2xl font-black">
                            {comparison.totalDelta > 0 ? "+" : ""}
                            {comparison.totalDelta}
                          </p>
                        </CardContent>
                      </Card>

                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        {submission.result.dimensions.map((dimension) => {
                          const delta = comparison.dimensionDelta[dimension.dimension];
                          return (
                            <Card key={dimension.dimension}>
                              <CardContent className="py-3">
                                <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                                  {getDimensionLabel(dimension.dimension)}
                                </p>
                                <p className="mt-1 text-lg font-black">
                                  {delta > 0 ? "+" : ""}
                                  {delta}
                                </p>
                              </CardContent>
                            </Card>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Button asChild variant="outline" className="rounded-full">
                <Link href="/encuesta">Realizar otra respuesta</Link>
              </Button>
              <Button asChild className="rounded-full">
                <Link href="/">Volver al inicio</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
