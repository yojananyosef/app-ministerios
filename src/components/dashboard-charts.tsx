"use client";

import { Area, AreaChart, CartesianGrid, XAxis } from "recharts";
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
            <ChartContainer config={chartConfig} className="h-[220px] w-full">
              <AreaChart
                accessibilityLayer
                data={chartData}
                margin={{ left: 12, right: 12, top: 4, bottom: 4 }}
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
