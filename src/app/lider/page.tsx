"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { DimensionBars, RecentTrendChart } from "@/components/dashboard-charts";
import { SectionCards } from "@/components/section-cards";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <section className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <h1 className="text-3xl font-black text-foreground">Panel de Lider</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Vision general del ministerio {session?.ministryName ?? "sin sesion"}.
          </p>

          <div className="mt-4">
            {dataConnection === "connected" ? (
              <Badge className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 hover:bg-emerald-100">
                Base central conectada
              </Badge>
            ) : dataConnection === "not-configured" ? (
              <Badge className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 hover:bg-amber-100">
                Base central no configurada en este entorno
              </Badge>
            ) : (
              <Badge className="rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-800 hover:bg-rose-100">
                Problema al consultar la base central
              </Badge>
            )}
          </div>

          <div className="mt-5">
            <SectionCards
              totalResponses={summary.totalResponses}
              avgGlobal={summary.avgGlobal}
              activeMinistries={summary.activeMinistries}
              selectedLabel={session?.ministryName ?? "Ministerio"}
            />
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Ministerio</CardTitle>
              </CardHeader>
              <CardContent className="pt-0 text-lg font-black">
                {summary.dimensionAverages?.ministerio ?? 0}/24
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Mision</CardTitle>
              </CardHeader>
              <CardContent className="pt-0 text-lg font-black">
                {summary.dimensionAverages?.mision ?? 0}/24
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Gestion</CardTitle>
              </CardHeader>
              <CardContent className="pt-0 text-lg font-black">
                {summary.dimensionAverages?.gestion ?? 0}/24
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Espiritualidad</CardTitle>
              </CardHeader>
              <CardContent className="pt-0 text-lg font-black">
                {summary.dimensionAverages?.espiritualidad ?? 0}/24
              </CardContent>
            </Card>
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
            <p className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive">
              {loadError}
            </p>
          )}

          {permissions.detailedView ? (
            <div className="mt-6 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="text-muted-foreground">
                    <TableHead>Fecha</TableHead>
                    <TableHead>Participante</TableHead>
                    <TableHead>Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>{new Date(item.createdAt).toLocaleString()}</TableCell>
                      <TableCell>{item.participant}</TableCell>
                      <TableCell className="font-bold">{item.totalScore}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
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
