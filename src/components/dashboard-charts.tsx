"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

type DimensionAverages = {
  ministerio: number;
  mision: number;
  gestion: number;
  espiritualidad: number;
};

type DimensionBarsProps = {
  values: DimensionAverages;
};

type MinistryDistributionItem = {
  ministryName: string;
  total: number;
};

type MinistryDistributionChartProps = {
  items: MinistryDistributionItem[];
};

type TrendPoint = {
  label: string;
  score: number;
};

type RecentTrendChartProps = {
  points: TrendPoint[];
  maxScore: number;
};

type MinistryDimensionHeatmapItem = {
  ministryId: string;
  ministryName: string;
  responses: number;
  averages: DimensionAverages;
};

type MinistryDimensionHeatmapProps = {
  items: MinistryDimensionHeatmapItem[];
  threshold?: number;
  activeDimension?: keyof DimensionAverages | "all";
  onCellClick?: (payload: {
    ministryId: string;
    ministryName: string;
    dimension: keyof DimensionAverages;
    value: number;
  }) => void;
};

type ScoreDistributionBucket = {
  rangeLabel: string;
  count: number;
};

type ScoreDistributionHistogramProps = {
  items: ScoreDistributionBucket[];
};

const DIMENSION_LABELS: Array<{ key: keyof DimensionAverages; label: string; color: string }> = [
  { key: "ministerio", label: "Ministerio", color: "bg-sky-500" },
  { key: "mision", label: "Mision", color: "bg-emerald-500" },
  { key: "gestion", label: "Gestion", color: "bg-amber-500" },
  { key: "espiritualidad", label: "Espiritualidad", color: "bg-rose-500" },
];

export function DimensionBars({ values }: DimensionBarsProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-extrabold">Promedio por area</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {DIMENSION_LABELS.map((item) => {
          const rawValue = values[item.key] ?? 0;
          const value = Math.max(0, Math.min(24, rawValue));
          const width = Math.round((value / 24) * 100);
          return (
            <div key={item.key}>
              <div className="mb-1 flex items-center justify-between text-xs font-bold text-slate-600">
                <span>{item.label}</span>
                <span>{value}/24</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div className={`h-full rounded-full ${item.color}`} style={{ width: `${width}%` }} />
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

export function MinistryDistributionChart({ items }: MinistryDistributionChartProps) {
  const sorted = [...items].sort((a, b) => b.total - a.total).slice(0, 8);
  const top = sorted[0]?.total ?? 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-extrabold">Participacion por ministerio</CardTitle>
      </CardHeader>
      <CardContent>
      {sorted.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aun no hay respuestas registradas.</p>
      ) : (
        <div className="space-y-3">
          {sorted.map((item) => {
            const width = top ? Math.max(8, Math.round((item.total / top) * 100)) : 0;
            return (
              <div key={item.ministryName}>
                <div className="mb-1 flex items-center justify-between gap-2 text-xs font-semibold text-slate-600">
                  <span className="truncate">{item.ministryName}</span>
                  <span>{item.total}</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-slate-700"
                    style={{ width: `${width}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
      </CardContent>
    </Card>
  );
}

export function RecentTrendChart({ points, maxScore }: RecentTrendChartProps) {
  const safeMax = maxScore > 0 ? maxScore : 96;
  const chartData = points.map((point) => ({
    label: point.label,
    score: Math.max(0, Math.min(safeMax, point.score)),
  }));

  const chartConfig = {
    score: {
      label: "Puntaje",
      color: "var(--chart-4)",
    },
  } satisfies ChartConfig;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-extrabold">Tendencia reciente del puntaje</CardTitle>
      </CardHeader>
      <CardContent>
        {chartData.length < 2 ? (
          <p className="text-sm text-muted-foreground">
            Se necesitan al menos 2 respuestas para ver tendencia.
          </p>
        ) : (
          <>
            <ChartContainer config={chartConfig} className="h-[240px] w-full p-2">
              <AreaChart
                accessibilityLayer
                data={chartData}
                margin={{ left: 14, right: 14, top: 12, bottom: 12 }}
              >
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  minTickGap={24}
                />
                <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="line" />} />
                <Area
                  dataKey="score"
                  type="natural"
                  fill="var(--color-score)"
                  fillOpacity={0.25}
                  stroke="var(--color-score)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ChartContainer>
            <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
              <span>{chartData[0].label}</span>
              <span>{chartData[chartData.length - 1].label}</span>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function getHeatCellClass(value: number, threshold: number): string {
  if (value < threshold) return "bg-rose-500/25 text-rose-900";
  if (value >= 19) return "bg-emerald-500/25 text-emerald-900";
  if (value >= 15) return "bg-sky-500/25 text-sky-900";
  if (value >= 11) return "bg-amber-500/25 text-amber-900";
  return "bg-rose-500/25 text-rose-900";
}

export function MinistryDimensionHeatmap({
  items,
  threshold = 12,
  activeDimension = "all",
  onCellClick,
}: MinistryDimensionHeatmapProps) {
  const rows = [...items].sort((a, b) => b.responses - a.responses).slice(0, 10);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-extrabold">Heatmap ministerio x dimension</CardTitle>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay datos suficientes para el heatmap.</p>
        ) : (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">
              Click en una celda para filtrar por dimension critica (umbral {threshold}/24).
            </p>
            <div className="grid grid-cols-[1.5fr_repeat(4,minmax(44px,1fr))_70px] gap-1 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
              <span>Ministerio</span>
              <span className="text-center">Min</span>
              <span className="text-center">Mis</span>
              <span className="text-center">Ges</span>
              <span className="text-center">Esp</span>
              <span className="text-right">N</span>
            </div>
            {rows.map((row) => (
              <div
                key={row.ministryName}
                className="grid grid-cols-[1.5fr_repeat(4,minmax(44px,1fr))_70px] items-center gap-1"
              >
                <span className="truncate text-xs font-semibold text-foreground">{row.ministryName}</span>
                <button
                  type="button"
                  onClick={() =>
                    onCellClick?.({
                      ministryId: row.ministryId,
                      ministryName: row.ministryName,
                      dimension: "ministerio",
                      value: row.averages.ministerio,
                    })
                  }
                  className={`rounded-md px-1 py-1 text-center text-xs font-bold transition hover:opacity-90 ${getHeatCellClass(row.averages.ministerio, threshold)} ${
                    activeDimension === "ministerio" ? "ring-2 ring-primary" : ""
                  }`}
                  title="Filtrar por criticidad en Ministerio"
                >
                  {row.averages.ministerio}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onCellClick?.({
                      ministryId: row.ministryId,
                      ministryName: row.ministryName,
                      dimension: "mision",
                      value: row.averages.mision,
                    })
                  }
                  className={`rounded-md px-1 py-1 text-center text-xs font-bold transition hover:opacity-90 ${getHeatCellClass(row.averages.mision, threshold)} ${
                    activeDimension === "mision" ? "ring-2 ring-primary" : ""
                  }`}
                  title="Filtrar por criticidad en Mision"
                >
                  {row.averages.mision}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onCellClick?.({
                      ministryId: row.ministryId,
                      ministryName: row.ministryName,
                      dimension: "gestion",
                      value: row.averages.gestion,
                    })
                  }
                  className={`rounded-md px-1 py-1 text-center text-xs font-bold transition hover:opacity-90 ${getHeatCellClass(row.averages.gestion, threshold)} ${
                    activeDimension === "gestion" ? "ring-2 ring-primary" : ""
                  }`}
                  title="Filtrar por criticidad en Gestion"
                >
                  {row.averages.gestion}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onCellClick?.({
                      ministryId: row.ministryId,
                      ministryName: row.ministryName,
                      dimension: "espiritualidad",
                      value: row.averages.espiritualidad,
                    })
                  }
                  className={`rounded-md px-1 py-1 text-center text-xs font-bold transition hover:opacity-90 ${getHeatCellClass(row.averages.espiritualidad, threshold)} ${
                    activeDimension === "espiritualidad" ? "ring-2 ring-primary" : ""
                  }`}
                  title="Filtrar por criticidad en Espiritualidad"
                >
                  {row.averages.espiritualidad}
                </button>
                <span className="text-right text-xs font-semibold text-muted-foreground">{row.responses}</span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function ScoreDistributionHistogram({ items }: ScoreDistributionHistogramProps) {
  const chartConfig = {
    count: {
      label: "Respuestas",
      color: "var(--chart-2)",
    },
  } satisfies ChartConfig;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-extrabold">Distribucion de puntajes</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 || items.every((item) => item.count === 0) ? (
          <p className="text-sm text-muted-foreground">No hay respuestas para construir el histograma.</p>
        ) : (
          <ChartContainer config={chartConfig} className="h-[240px] w-full">
            <BarChart accessibilityLayer data={items} margin={{ top: 4, right: 8, left: 0, bottom: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="rangeLabel" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis allowDecimals={false} width={30} tickLine={false} axisLine={false} />
              <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="line" />} />
              <Bar dataKey="count" fill="var(--color-count)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}
