"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FileSpreadsheet, FileText } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import {
  DimensionBars,
  MinistryDimensionHeatmap,
  MinistryDistributionChart,
  RecentTrendChart,
  ScoreDistributionHistogram,
} from "@/components/dashboard-charts";
import { SectionCards } from "@/components/section-cards";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DEMOGRAPHIC_QUESTIONS, FE_STUDY_QUESTIONS } from "@/lib/survey-data";
import { useServerSession } from "@/lib/use-server-session";

type InsightOption = {
  option: string;
  code: string;
  text: string;
  count: number;
  percent: number;
};

type QuestionInsight = {
  id: string;
  label: string;
  total: number;
  withoutAnswer: number;
  options: InsightOption[];
  topOption: InsightOption | null;
};

function splitOption(option: string) {
  const match = option.match(/^([A-D])\)\s*(.*)$/);
  if (!match) {
    return { code: "", text: option };
  }

  return {
    code: `${match[1]})`,
    text: match[2],
  };
}

function buildQuestionInsights(
  questions: Array<{ id: string; label: string; options: string[] }>,
  rows: DashboardRow[],
): QuestionInsight[] {
  return questions.map((question) => {
    const counts = question.options.reduce<Record<string, number>>((acc, option) => {
      acc[option] = 0;
      return acc;
    }, {});

    let withoutAnswer = 0;

    rows.forEach((row) => {
      const answer = row.demographics?.[question.id];
      if (!answer) {
        withoutAnswer += 1;
        return;
      }

      if (Object.prototype.hasOwnProperty.call(counts, answer)) {
        counts[answer] += 1;
        return;
      }

      withoutAnswer += 1;
    });

    const total = rows.length;
    const options = question.options.map((option) => {
      const count = counts[option] ?? 0;
      const percent = total ? Math.round((count / total) * 100) : 0;
      const parts = splitOption(option);

      return {
        option,
        code: parts.code,
        text: parts.text,
        count,
        percent,
      };
    });

    const topOption = [...options].sort((a, b) => b.count - a.count)[0] ?? null;

    return {
      id: question.id,
      label: question.label,
      total,
      withoutAnswer,
      options,
      topOption,
    };
  });
}

type DashboardRow = {
  id: string;
  createdAt: string;
  ministryId: string;
  ministryName: string;
  participant: string;
  role: "admin" | "leader" | "member";
  demographics: Record<string, string>;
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
  const ALERT_THRESHOLD = 12;

  const router = useRouter();
  const { session, isLoading } = useServerSession();
  const [rows, setRows] = useState<DashboardRow[]>([]);
  const [ministriesAccess, setMinistriesAccess] = useState<MinistryAccess[]>([]);
  const [isUpdatingAccess, setIsUpdatingAccess] = useState<string | null>(null);
  const [loadError, setLoadError] = useState("");
  const [selectedMinistryId, setSelectedMinistryId] = useState<string>("all");
  const [criticalDimensionFilter, setCriticalDimensionFilter] = useState<
    "all" | "ministerio" | "mision" | "gestion" | "espiritualidad"
  >("all");
  const [histogramBucketCount, setHistogramBucketCount] = useState<"6" | "8" | "10">("8");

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

        // setSummary(body.summary); // Removed unused summary state
        setRows(body.rows);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Error al cargar dashboard.";
        setLoadError(message);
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

  const tableRows = useMemo(() => {
    if (criticalDimensionFilter === "all") return filteredRows;
    return filteredRows.filter(
      (row) => (row.dimensionScores[criticalDimensionFilter] ?? 0) <= ALERT_THRESHOLD,
    );
  }, [filteredRows, criticalDimensionFilter]);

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

  const ministryDimensionHeatmap = useMemo(() => {
    const grouped = filteredRows.reduce<
      Record<
        string,
        {
          ministryName: string;
          responses: number;
          ministerio: number;
          mision: number;
          gestion: number;
          espiritualidad: number;
        }
      >
    >((acc, row) => {
      const key = row.ministryId || row.ministryName;
      if (!acc[key]) {
        acc[key] = {
          ministryName: row.ministryName,
          responses: 0,
          ministerio: 0,
          mision: 0,
          gestion: 0,
          espiritualidad: 0,
        };
      }

      acc[key].responses += 1;
      acc[key].ministerio += row.dimensionScores.ministerio ?? 0;
      acc[key].mision += row.dimensionScores.mision ?? 0;
      acc[key].gestion += row.dimensionScores.gestion ?? 0;
      acc[key].espiritualidad += row.dimensionScores.espiritualidad ?? 0;
      return acc;
    }, {});

    return Object.values(grouped).map((item) => ({
      ministryId:
        filteredRows.find((row) => row.ministryName === item.ministryName)?.ministryId ??
        item.ministryName,
      ministryName: item.ministryName,
      responses: item.responses,
      averages: {
        ministerio: Math.round(item.ministerio / item.responses),
        mision: Math.round(item.mision / item.responses),
        gestion: Math.round(item.gestion / item.responses),
        espiritualidad: Math.round(item.espiritualidad / item.responses),
      },
    }));
  }, [filteredRows]);

  const scoreDistribution = useMemo(() => {
    if (filteredRows.length === 0) return [];

    const maxScore = Math.max(96, ...filteredRows.map((row) => row.totalMax || 96));
    const bucketCount = Number(histogramBucketCount);
    const bucketSize = Math.max(1, Math.ceil(maxScore / bucketCount));

    const buckets = Array.from({ length: bucketCount }, (_, idx) => {
      const start = idx * bucketSize;
      const end = idx === bucketCount - 1 ? maxScore : (idx + 1) * bucketSize - 1;
      return {
        rangeLabel: `${start}-${end}`,
        count: 0,
      };
    });

    filteredRows.forEach((row) => {
      const safeScore = Math.max(0, Math.min(maxScore, row.totalScore ?? 0));
      const bucketIndex = Math.min(bucketCount - 1, Math.floor(safeScore / bucketSize));
      buckets[bucketIndex].count += 1;
    });

    return buckets;
  }, [filteredRows, histogramBucketCount]);

  const ministryAlerts = useMemo(() => {
    return ministryDimensionHeatmap
      .map((item) => {
        const criticalDimensions = [
          item.averages.ministerio <= ALERT_THRESHOLD ? "Ministerio" : null,
          item.averages.mision <= ALERT_THRESHOLD ? "Mision" : null,
          item.averages.gestion <= ALERT_THRESHOLD ? "Gestion" : null,
          item.averages.espiritualidad <= ALERT_THRESHOLD ? "Espiritualidad" : null,
        ].filter(Boolean) as string[];

        return {
          ministryId: item.ministryId,
          ministryName: item.ministryName,
          criticalDimensions,
        };
      })
      .filter((item) => item.criticalDimensions.length > 0)
      .sort((a, b) => b.criticalDimensions.length - a.criticalDimensions.length);
  }, [ministryDimensionHeatmap]);

  const fePerceptionInsights = useMemo(
    () => buildQuestionInsights(FE_STUDY_QUESTIONS, filteredRows),
    [filteredRows],
  );

  const demographicInsights = useMemo(
    () => buildQuestionInsights(DEMOGRAPHIC_QUESTIONS, filteredRows),
    [filteredRows],
  );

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

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const exportXlsx = async () => {
    try {
      const response = await fetch("/api/admin/export?format=xlsx");
      if (!response.ok) throw new Error("Export backend no disponible");
      const blob = await response.blob();
      triggerDownload(blob, "reporte_ministerios_detallado.xlsx");
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "No se pudo exportar XLSX.");
    }
  };

  const exportPdf = async () => {
    try {
      const response = await fetch("/api/admin/export?format=pdf");
      if (!response.ok) throw new Error("Export backend no disponible");
      const blob = await response.blob();
      triggerDownload(blob, "reporte_ministerios_detallado.pdf");
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "No se pudo exportar PDF.");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <section className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <h1 className="text-3xl font-black text-foreground">Dashboard Administrador</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Vision general de avances, participacion y resultados por ministerio.
          </p>

          <div className="mt-5">
            <SectionCards
              totalResponses={filteredSummary.totalResponses}
              avgGlobal={filteredSummary.avgGlobal}
              activeMinistries={filteredSummary.activeMinistries}
              selectedLabel={
                selectedMinistryId === "all"
                  ? "Todos los ministerios"
                  : (ministryOptions.find((item) => item.id === selectedMinistryId)?.name ??
                    "Ministerio")
              }
            />
          </div>

          <div className="mt-5 rounded-2xl border border-border bg-muted/40 p-4">
            <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Filtro de ministerio
            </label>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
              <Select value={selectedMinistryId} onValueChange={setSelectedMinistryId}>
                <SelectTrigger className="w-full sm:max-w-sm">
                  <SelectValue placeholder="Selecciona ministerio" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los ministerios</SelectItem>
                  {ministryOptions.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-sm text-muted-foreground">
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

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div className="lg:col-span-1">
              <MinistryDimensionHeatmap
                items={ministryDimensionHeatmap}
                threshold={ALERT_THRESHOLD}
                activeDimension={criticalDimensionFilter}
                onCellClick={({ dimension }) => {
                  setCriticalDimensionFilter((prev) => (prev === dimension ? "all" : dimension));
                }}
              />
            </div>
            <div className="lg:col-span-1">
              <ScoreDistributionHistogram items={scoreDistribution} />
              <div className="mt-3 flex items-center justify-end gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Buckets
                </span>
                <Select
                  value={histogramBucketCount}
                  onValueChange={(value) => setHistogramBucketCount(value as "6" | "8" | "10")}
                >
                  <SelectTrigger className="h-8 w-[110px]">
                    <SelectValue placeholder="Buckets" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="6">6</SelectItem>
                    <SelectItem value="8">8</SelectItem>
                    <SelectItem value="10">10</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <section className="mt-6 rounded-2xl border border-border bg-muted/30 p-4 sm:p-5">
            <h2 className="text-lg font-extrabold text-foreground">
              Como visualizan los ministerios a FE Chile
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Distribucion de respuestas del bloque previo (Estudio FE), con el mismo filtro de
              ministerio aplicado arriba.
            </p>

            {filteredRows.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">
                Aun no hay respuestas para mostrar percepcion sobre FE.
              </p>
            ) : (
              <div className="mt-4 grid gap-3 lg:grid-cols-2">
                {fePerceptionInsights.map((question) => (
                  <div key={question.id} className="rounded-xl border border-border bg-card p-3">
                    <p className="text-sm font-extrabold leading-6 text-foreground">{question.label}</p>
                    <div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span>Base: {question.total} respuestas</span>
                      <span>Sin respuesta: {question.withoutAnswer}</span>
                    </div>

                    <div className="mt-3 space-y-2">
                      {question.options.map((item) => (
                        <div key={item.option}>
                          <div className="mb-1 flex items-center justify-between gap-2 text-xs font-semibold text-foreground">
                            <span>{item.code || "Opcion"}</span>
                            <span>
                              {item.count} ({item.percent}%)
                            </span>
                          </div>
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{ width: `${item.percent}%` }}
                            />
                          </div>
                          <p className="mt-1 text-[11px] leading-4 text-muted-foreground">{item.text}</p>
                        </div>
                      ))}
                    </div>

                    {question.topOption && (
                      <p className="mt-3 text-xs text-muted-foreground">
                        Tendencia principal: {question.topOption.code || "Opcion"} con{" "}
                        {question.topOption.percent}%.
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="mt-6 rounded-2xl border border-border bg-muted/30 p-4 sm:p-5">
            <h2 className="text-lg font-extrabold text-foreground">Panorama de datos demograficos</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Distribucion por alternativa en las 5 preguntas demograficas del instrumento.
            </p>

            {filteredRows.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">
                Aun no hay respuestas para mostrar tendencias demograficas.
              </p>
            ) : (
              <div className="mt-4 grid gap-3 lg:grid-cols-2">
                {demographicInsights.map((question) => (
                  <div key={question.id} className="rounded-xl border border-border bg-card p-3">
                    <p className="text-sm font-extrabold leading-6 text-foreground">{question.label}</p>
                    <div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span>Base: {question.total} respuestas</span>
                      <span>Sin respuesta: {question.withoutAnswer}</span>
                    </div>

                    <div className="mt-3 space-y-2">
                      {question.options.map((item) => (
                        <div key={item.option}>
                          <div className="mb-1 flex items-center justify-between gap-2 text-xs font-semibold text-foreground">
                            <span className="text-[11px] leading-4">{item.text}</span>
                            <span>
                              {item.count} ({item.percent}%)
                            </span>
                          </div>
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-chart-2"
                              style={{ width: `${item.percent}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    {question.topOption && (
                      <p className="mt-3 text-xs text-muted-foreground">
                        Tendencia principal: {question.topOption.text} con {question.topOption.percent}%.
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {ministryAlerts.length > 0 && (
            <div className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold uppercase tracking-wide text-amber-900">
                  Alertas automaticas por umbral ({ALERT_THRESHOLD}/24)
                </h3>
                {criticalDimensionFilter !== "all" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setCriticalDimensionFilter("all")}
                  >
                    Limpiar filtro critico
                  </Button>
                )}
              </div>
              <div className="mt-3 grid gap-2 md:grid-cols-2">
                {ministryAlerts.slice(0, 8).map((item) => (
                  <div
                    key={item.ministryId}
                    className="rounded-xl border border-amber-200 bg-white px-3 py-2"
                  >
                    <p className="text-sm font-bold text-foreground">{item.ministryName}</p>
                    <p className="text-xs text-amber-800">
                      Dimensiones bajo umbral: {item.criticalDimensions.join(", ")}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {loadError && (
            <p className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive">
              {loadError}
            </p>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Button
              type="button"
              onClick={exportPdf}
              variant="outline"
              className="rounded-full"
            >
              <FileText className="size-4" />
              Exportar PDF
            </Button>
            <Button
              type="button"
              onClick={exportXlsx}
              className="rounded-full"
            >
              <FileSpreadsheet className="size-4" />
              Exportar EXCEL
            </Button>
          </div>

          <div className="mt-6 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="text-muted-foreground">
                  <TableHead>Fecha</TableHead>
                  <TableHead>Ministerio</TableHead>
                  <TableHead>Participante</TableHead>
                  <TableHead>Min</TableHead>
                  <TableHead>Mis</TableHead>
                  <TableHead>Ges</TableHead>
                  <TableHead>Esp</TableHead>
                  <TableHead>Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tableRows.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>{new Date(item.createdAt).toLocaleString()}</TableCell>
                    <TableCell>{item.ministryName}</TableCell>
                    <TableCell>{item.participant}</TableCell>
                    <TableCell className="font-semibold">{item.dimensionScores.ministerio ?? 0}</TableCell>
                    <TableCell className="font-semibold">{item.dimensionScores.mision ?? 0}</TableCell>
                    <TableCell className="font-semibold">{item.dimensionScores.gestion ?? 0}</TableCell>
                    <TableCell className="font-semibold">{item.dimensionScores.espiritualidad ?? 0}</TableCell>
                    <TableCell className="font-bold">{item.totalScore}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {criticalDimensionFilter !== "all" && (
              <p className="mt-2 text-xs font-semibold text-muted-foreground">
                Tabla filtrada por criticidad en <span className="text-foreground">{criticalDimensionFilter}</span>
                : mostrando respuestas con puntaje menor o igual a {ALERT_THRESHOLD}.
              </p>
            )}
          </div>

          <section className="mt-8 rounded-2xl border border-border p-4 sm:p-5">
            <h2 className="text-lg font-extrabold text-foreground">
              Permisos de detalle para lideres
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Como administrador de Fundacion Fe, habilitas si cada lider puede ver panel detallado de su ministerio.
            </p>

            <div className="mt-4 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="text-muted-foreground">
                    <TableHead>Ministerio</TableHead>
                    <TableHead>Usuario</TableHead>
                    <TableHead>Detalle lider</TableHead>
                    <TableHead>Accion</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ministriesAccess.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-semibold">{item.name}</TableCell>
                      <TableCell className="text-muted-foreground">{item.username}</TableCell>
                      <TableCell>
                        <Badge
                          className={
                            item.leaderDetailedEnabled
                              ? "rounded-full bg-emerald-100 text-emerald-800 hover:bg-emerald-100"
                              : "rounded-full bg-secondary text-secondary-foreground hover:bg-secondary"
                          }
                        >
                          {item.leaderDetailedEnabled ? "Habilitado" : "General"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isUpdatingAccess === item.id}
                          onClick={() =>
                            toggleLeaderDetail(item.id, item.leaderDetailedEnabled)
                          }
                          className="rounded-full"
                        >
                          {isUpdatingAccess === item.id
                            ? "Guardando..."
                            : item.leaderDetailedEnabled
                              ? "Pasar a General"
                              : "Habilitar Detalle"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </section>
        </section>
      </main>
    </div>
  );
}
