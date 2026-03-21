"use client";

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
    <section className="rounded-2xl border border-slate-200 bg-white p-4">
      <h3 className="text-sm font-extrabold text-slate-900">Promedio por area</h3>
      <div className="mt-4 space-y-3">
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
      </div>
    </section>
  );
}

export function MinistryDistributionChart({ items }: MinistryDistributionChartProps) {
  const sorted = [...items].sort((a, b) => b.total - a.total).slice(0, 8);
  const top = sorted[0]?.total ?? 0;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4">
      <h3 className="text-sm font-extrabold text-slate-900">Participacion por ministerio</h3>
      {sorted.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">Aun no hay respuestas registradas.</p>
      ) : (
        <div className="mt-4 space-y-3">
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
    </section>
  );
}

export function RecentTrendChart({ points, maxScore }: RecentTrendChartProps) {
  const width = 100;
  const height = 44;
  const safeMax = maxScore > 0 ? maxScore : 1;

  const path = points
    .map((point, index) => {
      const x = points.length <= 1 ? width / 2 : (index / (points.length - 1)) * width;
      const y = height - (Math.max(0, Math.min(safeMax, point.score)) / safeMax) * height;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4">
      <h3 className="text-sm font-extrabold text-slate-900">Tendencia reciente del puntaje</h3>
      {points.length < 2 ? (
        <p className="mt-3 text-sm text-slate-500">Se necesitan al menos 2 respuestas para ver tendencia.</p>
      ) : (
        <>
          <div className="mt-3 rounded-xl bg-slate-50 p-3">
            <svg viewBox="0 0 100 44" className="h-24 w-full" aria-hidden>
              <polyline
                points={path}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="text-sky-600"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
            <span>{points[0].label}</span>
            <span>{points[points.length - 1].label}</span>
          </div>
        </>
      )}
    </section>
  );
}
