"use client";

import { useEffect, useMemo, useState, Fragment } from "react";
import { useRouter } from "next/navigation";
import { FileSpreadsheet, FileText, Trash2, Download, Eye, ChevronDown, ChevronUp, Calendar, Users, Briefcase, ExternalLink, Store, UserPlus, Edit, Check, X } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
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
  sharedPassword?: string;
  leaderPin?: string;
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

  // Public submissions states
  const [publicSubmissions, setPublicSubmissions] = useState<any[]>([]);
  const [isLoadingPublic, setIsLoadingPublic] = useState(false);
  const [expandedSubRowId, setExpandedSubRowId] = useState<string | null>(null);

  // New ministry user creation states
  const [newMinistryName, setNewMinistryName] = useState("");
  const [newMinistryUsername, setNewMinistryUsername] = useState("");
  const [newMinistryPassword, setNewMinistryPassword] = useState("");
  const [newMinistryLeaderPin, setNewMinistryLeaderPin] = useState("");
  const [isCreatingMinistry, setIsCreatingMinistry] = useState(false);

  // Inline editing states for ministry users
  const [editingMinistryId, setEditingMinistryId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editUsername, setEditUsername] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [editPin, setEditPin] = useState("");
  const [isUpdatingMinistry, setIsUpdatingMinistry] = useState(false);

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

  // Load public submissions
  useEffect(() => {
    if (isLoading || !session || session.role !== "admin") return;

    const loadPublicSubmissions = async () => {
      setIsLoadingPublic(true);
      try {
        const response = await fetch("/api/admin/public-submissions", { cache: "no-store" });
        const body = await response.json();
        if (response.ok && body.ok) {
          setPublicSubmissions(body.submissions);
        }
      } catch (err) {
        console.error("Error al cargar respuestas públicas", err);
      } finally {
        setIsLoadingPublic(false);
      }
    };

    void loadPublicSubmissions();
  }, [isLoading, session]);

  const deletePublicSubmission = async (id: string) => {
    if (!confirm("¿Estás seguro de que deseas eliminar este registro?")) return;
    try {
      const response = await fetch(`/api/admin/public-submissions?id=${id}`, {
        method: "DELETE",
      });
      const body = await response.json();
      if (response.ok && body.ok) {
        setPublicSubmissions((prev) => prev.filter((item) => item.id !== id));
        toast.success("Registro eliminado exitosamente.");
      } else {
        toast.error(body.message || "No fue posible eliminar el registro.");
      }
    } catch (err) {
      toast.error("Error inesperado al eliminar.");
    }
  };

  const deleteSurveySubmission = async (id: string) => {
    if (!confirm("¿Estás seguro de que deseas eliminar esta respuesta? Esta acción es irreversible y recalculará las métricas del panel.")) {
      return;
    }
    try {
      const response = await fetch(`/api/admin/survey-submissions?id=${id}`, {
        method: "DELETE",
      });
      const body = await response.json();
      if (response.ok && body.ok) {
        setRows((prev) => prev.filter((item) => item.id !== id));
        toast.success("Respuesta de encuesta eliminada exitosamente.");
      } else {
        toast.error(body.message || "No fue posible eliminar la respuesta.");
      }
    } catch (err) {
      toast.error("Error inesperado al eliminar la respuesta.");
    }
  };

  const downloadBase64File = (base64Content: string, fileName: string) => {
    const link = document.createElement("a");
    link.href = base64Content;
    if (base64Content.startsWith("http://") || base64Content.startsWith("https://")) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    } else {
      link.download = fileName;
    }
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportPublicSubmissionsToCsv = (formType: string, filename: string) => {
    const filtered = publicSubmissions.filter((item) => item.form_type === formType);
    if (filtered.length === 0) {
      toast.error("No hay registros para exportar.");
      return;
    }
    
    let csvContent = "\ufeffFecha,Ministerio,Detalles del Registro\n";
    
    if (formType === "stand_inscription") {
      csvContent = "\ufeffFecha,Ministerio,Encargado,Ayudante,Telefono,Email,Workshop\n";
      filtered.forEach((row) => {
        csvContent += `"${new Date(row.created_at).toLocaleString()}","${row.data.ministry || ""}","${row.data.manager_name || ""}","${row.data.helper_name || ""}","${row.data.phone || ""}","${row.data.email || ""}","${row.data.workshop_attendance || ""}"\n`;
      });
    } else if (formType === "new_ministry") {
      csvContent = "\ufeffFecha,Ministerio,Lider,Email,Telefono,Region,Comuna,Definicion Concepto,Descripcion Actividades\n";
      filtered.forEach((row) => {
        const concept = (row.data.concept_definition || "").replace(/"/g, '""').replace(/\n/g, " ");
        const desc = (row.data.ministry_description || "").replace(/"/g, '""').replace(/\n/g, " ");
        csvContent += `"${new Date(row.created_at).toLocaleString()}","${row.data.ministry_name || ""}","${row.data.leader_name || ""}","${row.data.email || ""}","${row.data.phone || ""}","${row.data.region || ""}","${row.data.comuna || ""}","${concept}","${desc}"\n`;
      });
    } else if (formType === "project_postulation") {
      csvContent = "\ufeffFecha,Ministerio,Lider,Telefono,Descripcion Proyecto,Objetivos,Contribucion Mision,Compromiso Actividades\n";
      filtered.forEach((row) => {
        const desc = (row.data.project_description || "").replace(/"/g, '""').replace(/\n/g, " ");
        const objs = (row.data.project_objectives || "").replace(/"/g, '""').replace(/\n/g, " ");
        const contr = (row.data.mission_contribution || "").replace(/"/g, '""').replace(/\n/g, " ");
        csvContent += `"${new Date(row.created_at).toLocaleString()}","${row.data.ministry_name || ""}","${row.data.leader_name || ""}","${row.data.phone || ""}","${desc}","${objs}","${contr}","${row.data.agreement ? "Aceptado" : "No aceptado"}"\n`;
      });
    }
    
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Archivo CSV exportado exitosamente.");
  };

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

  const handleCreateMinistry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMinistryName.trim() || !newMinistryUsername.trim() || !newMinistryPassword.trim() || !newMinistryLeaderPin.trim()) {
      toast.error("Por favor completa todos los campos del nuevo ministerio.");
      return;
    }

    setIsCreatingMinistry(true);
    try {
      const response = await fetch("/api/admin/ministries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newMinistryName,
          username: newMinistryUsername,
          sharedPassword: newMinistryPassword,
          leaderPin: newMinistryLeaderPin,
        }),
      });

      const body = await response.json();
      if (!response.ok || !body.ok) {
        throw new Error(body.message || "Error al crear el ministerio.");
      }

      toast.success("¡Ministerio creado exitosamente!");
      
      // Append the new ministry to ministriesAccess state and sort it by name
      setMinistriesAccess((prev) => 
        [...prev, body.ministry].sort((a, b) => a.name.localeCompare(b.name))
      );
      
      // Reset form fields
      setNewMinistryName("");
      setNewMinistryUsername("");
      setNewMinistryPassword("");
      setNewMinistryLeaderPin("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al registrar el ministerio.");
    } finally {
      setIsCreatingMinistry(false);
    }
  };

  const handleUpdateMinistry = async (id: string) => {
    if (!editName.trim() || !editUsername.trim() || !editPassword.trim() || !editPin.trim()) {
      toast.error("Por favor completa todos los campos del ministerio.");
      return;
    }

    setIsUpdatingMinistry(true);
    try {
      const response = await fetch("/api/admin/ministries", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          name: editName,
          username: editUsername,
          sharedPassword: editPassword,
          leaderPin: editPin,
        }),
      });

      const body = await response.json();
      if (!response.ok || !body.ok) {
        throw new Error(body.message || "Error al modificar el ministerio.");
      }

      toast.success("¡Ministerio modificado exitosamente!");
      
      // Update state
      setMinistriesAccess((prev) =>
        prev
          .map((item) => (item.id === id ? body.ministry : item))
          .sort((a, b) => a.name.localeCompare(b.name))
      );
      
      setEditingMinistryId(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al modificar el ministerio.");
    } finally {
      setIsUpdatingMinistry(false);
    }
  };

  const handleDeleteMinistry = async (id: string, name: string) => {
    if (!confirm(`¿Estás seguro de que deseas eliminar por completo el ministerio "${name}"?\n\nEsta acción no se puede deshacer y borrará permanentemente sus encuestas y postulaciones asociadas.`)) {
      return;
    }

    try {
      const response = await fetch(`/api/admin/ministries?id=${id}`, {
        method: "DELETE",
      });

      const body = await response.json();
      if (!response.ok || !body.ok) {
        throw new Error(body.message || "Error al eliminar el ministerio.");
      }

      toast.success("¡Ministerio eliminado exitosamente!");
      
      // Remove from state
      setMinistriesAccess((prev) => prev.filter((item) => item.id !== id));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al eliminar el ministerio.");
    }
  };

  const startEditing = (item: any) => {
    setEditingMinistryId(item.id);
    setEditName(item.name);
    setEditUsername(item.username);
    setEditPassword(item.sharedPassword || "");
    setEditPin(item.leaderPin || "");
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
      const response = await fetch(`/api/admin/export?format=xlsx&ministryId=${selectedMinistryId}`);
      if (!response.ok) throw new Error("Export backend no disponible");
      const blob = await response.blob();
      triggerDownload(blob, `reporte_ministerios_detallado_${selectedMinistryId}.xlsx`);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "No se pudo exportar XLSX.");
    }
  };

  const exportPdf = async () => {
    try {
      const response = await fetch(`/api/admin/export?format=pdf&ministryId=${selectedMinistryId}`);
      if (!response.ok) throw new Error("Export backend no disponible");
      const blob = await response.blob();
      triggerDownload(blob, `reporte_ministerios_detallado_${selectedMinistryId}.pdf`);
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

          <Tabs defaultValue="survey" className="mt-6 w-full">
            <div className="w-full overflow-x-auto scrollbar-none pb-1">
              <TabsList className="mb-6 rounded-full font-bold uppercase tracking-wider text-xs p-1 bg-muted inline-flex min-w-max">
                <TabsTrigger value="survey" className="rounded-full">Diagnóstico (Encuestas)</TabsTrigger>
                <TabsTrigger value="public" className="rounded-full">Formularios ({publicSubmissions.length})</TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="survey" className="space-y-6">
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
                      <TableHead className="w-[100px] text-right">Acción</TableHead>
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
                        <TableCell className="text-right">
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-full"
                            onClick={() => deleteSurveySubmission(item.id)}
                            title="Eliminar respuesta"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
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
                        <TableHead>Contraseña Principal</TableHead>
                        <TableHead>PIN del Líder</TableHead>
                        <TableHead>Detalle Líder</TableHead>
                        <TableHead className="w-[320px]">Acciones</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {ministriesAccess.map((item) => {
                        const isEditing = editingMinistryId === item.id;
                        return (
                          <TableRow key={item.id} className={isEditing ? "bg-primary/5" : ""}>
                            <TableCell className="font-semibold">
                              {isEditing ? (
                                <Input
                                  value={editName}
                                  onChange={(e) => setEditName(e.target.value)}
                                  className="h-8 py-1 max-w-[200px]"
                                />
                              ) : (
                                item.name
                              )}
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {isEditing ? (
                                <Input
                                  value={editUsername}
                                  onChange={(e) => setEditUsername(e.target.value)}
                                  className="h-8 py-1 max-w-[150px]"
                                />
                              ) : (
                                item.username
                              )}
                            </TableCell>
                            <TableCell className="font-mono text-xs">
                              {isEditing ? (
                                <Input
                                  value={editPassword}
                                  onChange={(e) => setEditPassword(e.target.value)}
                                  className="h-8 py-1 max-w-[150px] font-mono text-xs"
                                />
                              ) : (
                                item.sharedPassword || "admin2026"
                              )}
                            </TableCell>
                            <TableCell className="font-mono text-xs">
                              {isEditing ? (
                                <Input
                                  value={editPin}
                                  onChange={(e) => setEditPin(e.target.value)}
                                  className="h-8 py-1 max-w-[100px] font-mono text-xs"
                                />
                              ) : (
                                item.leaderPin || "4321"
                              )}
                            </TableCell>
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
                              {isEditing ? (
                                <div className="flex gap-2 items-center">
                                  <Button
                                    type="button"
                                    size="sm"
                                    className="h-8 gap-1 rounded-full font-bold bg-emerald-600 hover:bg-emerald-700 text-white"
                                    onClick={() => handleUpdateMinistry(item.id)}
                                    disabled={isUpdatingMinistry}
                                  >
                                    <Check className="h-3.5 w-3.5" /> Guardar
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    className="h-8 gap-1 rounded-full font-bold"
                                    onClick={() => setEditingMinistryId(null)}
                                  >
                                    <X className="h-3.5 w-3.5" /> Cancelar
                                  </Button>
                                </div>
                              ) : (
                                <div className="flex gap-1.5 items-center">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={isUpdatingAccess === item.id}
                                    onClick={() =>
                                      toggleLeaderDetail(item.id, item.leaderDetailedEnabled)
                                    }
                                    className="rounded-full text-xs font-semibold px-2.5 h-8"
                                  >
                                    {isUpdatingAccess === item.id
                                      ? "Guardando..."
                                      : item.leaderDetailedEnabled
                                        ? "Pasar a General"
                                        : "Habilitar Detalle"}
                                  </Button>
                                  <Button
                                    type="button"
                                    size="icon"
                                    variant="ghost"
                                    className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted rounded-full"
                                    onClick={() => startEditing(item)}
                                    title="Modificar ministerio"
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    type="button"
                                    size="icon"
                                    variant="ghost"
                                    className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-full"
                                    onClick={() => handleDeleteMinistry(item.id, item.name)}
                                    title="Eliminar ministerio"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </section>

              {/* Registrar Nuevo Ministerio */}
              <section className="mt-8 rounded-2xl border border-border p-4 sm:p-5 bg-card/65 shadow-md shadow-primary/5">
                <div className="flex items-center gap-2 mb-3">
                  <UserPlus className="h-5 w-5 text-primary" />
                  <h2 className="text-lg font-extrabold text-foreground">
                    Registrar Nuevo Usuario de Ministerio
                  </h2>
                </div>
                <p className="text-xs text-muted-foreground mb-4">
                  Crea una cuenta para un nuevo ministerio de apoyo. Al crearse, los miembros y líderes del ministerio podrán acceder a la plataforma para responder diagnósticos y postular proyectos.
                </p>

                <form onSubmit={handleCreateMinistry} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 items-end">
                  <div className="grid gap-1.5">
                    <Label htmlFor="newMinName" className="text-xs font-bold">
                      Nombre del Ministerio
                    </Label>
                    <Input
                      id="newMinName"
                      placeholder="Ej: Ministerio Infantil"
                      value={newMinistryName}
                      onChange={(e) => setNewMinistryName(e.target.value)}
                      required
                    />
                  </div>

                  <div className="grid gap-1.5">
                    <Label htmlFor="newMinUser" className="text-xs font-bold">
                      Usuario de Acceso (Minúsculas)
                    </Label>
                    <Input
                      id="newMinUser"
                      placeholder="Ej: infantilfe"
                      value={newMinistryUsername}
                      onChange={(e) => setNewMinistryUsername(e.target.value)}
                      required
                    />
                  </div>

                  <div className="grid gap-1.5">
                    <Label htmlFor="newMinPass" className="text-xs font-bold">
                      Contraseña Principal
                    </Label>
                    <Input
                      id="newMinPass"
                      type="text"
                      placeholder="Ej: infantil2026"
                      value={newMinistryPassword}
                      onChange={(e) => setNewMinistryPassword(e.target.value)}
                      required
                    />
                  </div>

                  <div className="grid gap-1.5">
                    <Label htmlFor="newMinPin" className="text-xs font-bold">
                      PIN del Líder
                    </Label>
                    <div className="flex gap-2">
                      <Input
                        id="newMinPin"
                        type="text"
                        placeholder="Ej: 4321"
                        value={newMinistryLeaderPin}
                        onChange={(e) => setNewMinistryLeaderPin(e.target.value)}
                        required
                        className="flex-1"
                      />
                      <Button type="submit" disabled={isCreatingMinistry} className="font-bold shrink-0">
                        {isCreatingMinistry ? "Creando..." : "Crear"}
                      </Button>
                    </div>
                  </div>
                </form>
              </section>
            </TabsContent>

            <TabsContent value="public" className="space-y-8 mt-4">
              <Tabs defaultValue="stand_inscription" className="w-full">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4 pb-2 border-b border-border">
                  <div className="w-full sm:w-auto overflow-x-auto scrollbar-none pb-1 sm:pb-0">
                    <TabsList className="rounded-full font-bold text-xs uppercase tracking-wider bg-muted p-1 inline-flex min-w-max">
                      <TabsTrigger value="stand_inscription" className="rounded-full flex gap-1.5 items-center">
                        <Store className="size-3.5" />
                        Stands ({publicSubmissions.filter(item => item.form_type === "stand_inscription").length})
                      </TabsTrigger>
                      <TabsTrigger value="new_ministry" className="rounded-full flex gap-1.5 items-center">
                        <Users className="size-3.5" />
                        Nuevos Min ({publicSubmissions.filter(item => item.form_type === "new_ministry").length})
                      </TabsTrigger>
                      <TabsTrigger value="project_postulation" className="rounded-full flex gap-1.5 items-center">
                        <Briefcase className="size-3.5" />
                        Proyectos ({publicSubmissions.filter(item => item.form_type === "project_postulation").length})
                      </TabsTrigger>
                    </TabsList>
                  </div>
                  
                  {/* CSV Export Buttons for each tab */}
                  <div className="flex gap-2">
                    <Button 
                      type="button" 
                      size="sm" 
                      onClick={() => exportPublicSubmissionsToCsv("stand_inscription", "comprobantes_y_stands.csv")}
                      className="rounded-full text-xs font-bold uppercase tracking-wider"
                    >
                      <FileSpreadsheet className="size-4" /> Exportar Stands
                    </Button>
                    <Button 
                      type="button" 
                      size="sm" 
                      onClick={() => exportPublicSubmissionsToCsv("new_ministry", "nuevos_ministerios.csv")}
                      variant="secondary"
                      className="rounded-full text-xs font-bold uppercase tracking-wider"
                    >
                      <FileSpreadsheet className="size-4" /> Exportar Nuevos Min
                    </Button>
                    <Button 
                      type="button" 
                      size="sm" 
                      onClick={() => exportPublicSubmissionsToCsv("project_postulation", "postulaciones_proyectos.csv")}
                      variant="outline"
                      className="rounded-full text-xs font-bold uppercase tracking-wider"
                    >
                      <FileSpreadsheet className="size-4" /> Exportar Proyectos
                    </Button>
                  </div>
                </div>

                {/* TAB CONTENT: Stand Inscriptions */}
                <TabsContent value="stand_inscription">
                  {publicSubmissions.filter(item => item.form_type === "stand_inscription").length === 0 ? (
                    <div className="py-8 text-center text-sm text-muted-foreground border border-dashed border-border rounded-2xl">
                      Aún no hay inscripciones de stands.
                    </div>
                  ) : (
                    <div className="overflow-x-auto border border-border rounded-2xl">
                      <Table>
                        <TableHeader>
                          <TableRow className="text-muted-foreground">
                            <TableHead>Fecha</TableHead>
                            <TableHead>Ministerio</TableHead>
                            <TableHead>Encargado</TableHead>
                            <TableHead>Ayudante</TableHead>
                            <TableHead>Contacto</TableHead>
                            <TableHead>Workshop</TableHead>
                            <TableHead>Comprobantes</TableHead>
                            <TableHead className="w-[80px]">Acciones</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {publicSubmissions
                            .filter(item => item.form_type === "stand_inscription")
                            .map((row) => (
                              <TableRow key={row.id}>
                                <TableCell className="text-xs">{new Date(row.created_at).toLocaleString()}</TableCell>
                                <TableCell className="font-bold">{row.data.ministry}</TableCell>
                                <TableCell className="font-semibold text-xs">{row.data.manager_name}</TableCell>
                                <TableCell className="text-xs text-muted-foreground">{row.data.helper_name || "—"}</TableCell>
                                <TableCell className="text-xs">
                                  <div>{row.data.email}</div>
                                  <div className="text-muted-foreground">{row.data.phone}</div>
                                </TableCell>
                                <TableCell>
                                  <Badge className={
                                    row.data.workshop_attendance === "Confirmo asistencia" 
                                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                                      : "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                                  }>
                                    {row.data.workshop_attendance}
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  <div className="flex flex-col gap-1">
                                    {(row.files || []).map((file: any, fIdx: number) => (
                                      <Button
                                        key={fIdx}
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => downloadBase64File(file.content, file.name)}
                                        className="h-7 px-2 justify-start font-semibold text-[11px] gap-1 text-primary hover:bg-primary/10 rounded-lg max-w-[140px] truncate"
                                      >
                                        <Download className="size-3 shrink-0" />
                                        {file.name.replace("comprobante_", "").replace("calendario_", "").replace("costos_", "")}
                                      </Button>
                                    ))}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => deletePublicSubmission(row.id)}
                                    className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-full"
                                  >
                                    <Trash2 className="size-4" />
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </TabsContent>

                {/* TAB CONTENT: New Ministries */}
                <TabsContent value="new_ministry">
                  {publicSubmissions.filter(item => item.form_type === "new_ministry").length === 0 ? (
                    <div className="py-8 text-center text-sm text-muted-foreground border border-dashed border-border rounded-2xl">
                      Aún no hay registros de nuevos ministerios.
                    </div>
                  ) : (
                    <div className="overflow-x-auto border border-border rounded-2xl">
                      <Table>
                        <TableHeader>
                          <TableRow className="text-muted-foreground">
                            <TableHead>Fecha</TableHead>
                            <TableHead>Ministerio</TableHead>
                            <TableHead>Líder</TableHead>
                            <TableHead>Ubicación</TableHead>
                            <TableHead>Contacto</TableHead>
                            <TableHead>Respuestas</TableHead>
                            <TableHead className="w-[80px]">Acciones</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {publicSubmissions
                            .filter(item => item.form_type === "new_ministry")
                            .map((row) => (
                              <Fragment key={row.id}>
                                <TableRow>
                                  <TableCell className="text-xs">{new Date(row.created_at).toLocaleString()}</TableCell>
                                  <TableCell className="font-bold">{row.data.ministry_name}</TableCell>
                                  <TableCell className="font-semibold text-xs">{row.data.leader_name}</TableCell>
                                  <TableCell className="text-xs">
                                    {row.data.region} / {row.data.comuna}
                                  </TableCell>
                                  <TableCell className="text-xs">
                                    <div>{row.data.email}</div>
                                    <div className="text-muted-foreground">{row.data.phone}</div>
                                  </TableCell>
                                  <TableCell>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => setExpandedSubRowId(expandedSubRowId === row.id ? null : row.id)}
                                      className="h-7 text-xs font-bold gap-1 rounded-full text-primary hover:bg-primary/10"
                                    >
                                      <Eye className="size-3.5" />
                                      {expandedSubRowId === row.id ? "Ocultar" : "Ver respuestas"}
                                    </Button>
                                  </TableCell>
                                  <TableCell>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => deletePublicSubmission(row.id)}
                                      className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-full"
                                    >
                                      <Trash2 className="size-4" />
                                    </Button>
                                  </TableCell>
                                </TableRow>
                                {expandedSubRowId === row.id && (
                                  <TableRow className="bg-muted/30">
                                    <TableCell colSpan={7} className="p-4 space-y-4">
                                      <div className="rounded-2xl border border-border bg-card p-4 space-y-3 shadow-inner">
                                        <div>
                                          <p className="text-xs font-bold text-primary uppercase tracking-wider">¿Qué es un ministerio de apoyo y su función principal?</p>
                                          <p className="text-xs text-foreground mt-1 leading-relaxed whitespace-pre-wrap">{row.data.concept_definition}</p>
                                        </div>
                                        <hr className="border-border/60" />
                                        <div>
                                          <p className="text-xs font-bold text-primary uppercase tracking-wider">¿En qué consiste su ministerio de apoyo?</p>
                                          <p className="text-xs text-foreground mt-1 leading-relaxed whitespace-pre-wrap">{row.data.ministry_description}</p>
                                        </div>
                                      </div>
                                    </TableCell>
                                  </TableRow>
                                )}
                              </Fragment>
                            ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </TabsContent>

                {/* TAB CONTENT: Project Application */}
                <TabsContent value="project_postulation">
                  {publicSubmissions.filter(item => item.form_type === "project_postulation").length === 0 ? (
                    <div className="py-8 text-center text-sm text-muted-foreground border border-dashed border-border rounded-2xl">
                      Aún no hay postulaciones de proyectos.
                    </div>
                  ) : (
                    <div className="overflow-x-auto border border-border rounded-2xl">
                      <Table>
                        <TableHeader>
                          <TableRow className="text-muted-foreground">
                            <TableHead>Fecha</TableHead>
                            <TableHead>Ministerio / Proyecto</TableHead>
                            <TableHead>Líder</TableHead>
                            <TableHead>Contacto</TableHead>
                            <TableHead>Calendario y Costos</TableHead>
                            <TableHead>Proyecto</TableHead>
                            <TableHead className="w-[80px]">Acciones</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {publicSubmissions
                            .filter(item => item.form_type === "project_postulation")
                            .map((row) => (
                              <Fragment key={row.id}>
                                <TableRow>
                                  <TableCell className="text-xs">{new Date(row.created_at).toLocaleString()}</TableCell>
                                  <TableCell className="font-bold">
                                    <div>{row.data.ministry_name}</div>
                                    <div className="text-[10px] text-muted-foreground font-normal">Compromiso: Aceptado</div>
                                  </TableCell>
                                  <TableCell className="font-semibold text-xs">{row.data.leader_name}</TableCell>
                                  <TableCell className="text-xs">{row.data.phone}</TableCell>
                                  <TableCell>
                                    <div className="flex flex-col gap-1">
                                      {(row.files || []).map((file: any, fIdx: number) => (
                                        <Button
                                          key={fIdx}
                                          type="button"
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => downloadBase64File(file.content, file.name)}
                                          className="h-7 px-2 justify-start font-semibold text-[11px] gap-1 text-primary hover:bg-primary/10 rounded-lg max-w-[140px] truncate"
                                        >
                                          <Download className="size-3 shrink-0" />
                                          {file.name.replace("calendario_", "Calendario: ").replace("costos_", "Costos: ")}
                                        </Button>
                                      ))}
                                    </div>
                                  </TableCell>
                                  <TableCell>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => setExpandedSubRowId(expandedSubRowId === row.id ? null : row.id)}
                                      className="h-7 text-xs font-bold gap-1 rounded-full text-primary hover:bg-primary/10"
                                    >
                                      <Eye className="size-3.5" />
                                      {expandedSubRowId === row.id ? "Ocultar" : "Ver propuesta"}
                                    </Button>
                                  </TableCell>
                                  <TableCell>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => deletePublicSubmission(row.id)}
                                      className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-full"
                                    >
                                      <Trash2 className="size-4" />
                                    </Button>
                                  </TableCell>
                                </TableRow>
                                {expandedSubRowId === row.id && (
                                  <TableRow className="bg-muted/30">
                                    <TableCell colSpan={7} className="p-4 space-y-4">
                                      <div className="rounded-2xl border border-border bg-card p-4 space-y-3 shadow-inner">
                                        <div>
                                          <p className="text-xs font-bold text-primary uppercase tracking-wider">Descripción Detallada del Proyecto</p>
                                          <p className="text-xs text-foreground mt-1 leading-relaxed whitespace-pre-wrap">{row.data.project_description}</p>
                                        </div>
                                        <hr className="border-border/60" />
                                        <div>
                                          <p className="text-xs font-bold text-primary uppercase tracking-wider">Objetivos del Proyecto</p>
                                          <p className="text-xs text-foreground mt-1 leading-relaxed whitespace-pre-wrap">{row.data.project_objectives}</p>
                                        </div>
                                        <hr className="border-border/60" />
                                        <div>
                                          <p className="text-xs font-bold text-primary uppercase tracking-wider">Contribución a la Misión del Reino</p>
                                          <p className="text-xs text-foreground mt-1 leading-relaxed whitespace-pre-wrap">{row.data.mission_contribution}</p>
                                        </div>
                                      </div>
                                    </TableCell>
                                  </TableRow>
                                )}
                              </Fragment>
                            ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </TabsContent>
          </Tabs>
        </section>
      </main>
    </div>
  );
}

