"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Lightbulb, ArrowLeft, Upload, FileCheck, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import Link from "next/link";

type FileAttachment = {
  name: string;
  size: number;
  type: string;
  content: string; // Base64
};

export default function ProjectApplicationPage() {
  const router = useRouter();
  const [ministryName, setMinistryName] = useState("");
  const [leaderName, setLeaderName] = useState("");
  const [phone, setPhone] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [projectObjectives, setProjectObjectives] = useState("");
  const [missionContribution, setMissionContribution] = useState("");
  const [calendarFile, setCalendarFile] = useState<File | null>(null);
  const [costFile, setCostFile] = useState<File | null>(null);
  const [agreement, setAgreement] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCalendarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Direct cloud storage allows safe handling of up to 10 MB per file
    if (file.size > 10 * 1024 * 1024) {
      toast.warning("El archivo supera el límite de 10 MB.");
      return;
    }

    setCalendarFile(file);
    toast.success("Calendario de proyecto cargado localmente.");
  };

  const handleCostUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.warning("El archivo supera el límite de 10 MB.");
      return;
    }

    setCostFile(file);
    toast.success("Ficha de costos cargada localmente.");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !ministryName ||
      !leaderName ||
      !phone ||
      !projectDescription ||
      !projectObjectives ||
      !missionContribution
    ) {
      toast.error("Por favor, completa todos los campos obligatorios.");
      return;
    }

    if (!calendarFile || !costFile) {
      toast.error("Debes cargar tanto el calendario de etapas como la ficha de costos del proyecto.");
      return;
    }

    if (!agreement) {
      toast.error("Debes aceptar el compromiso de participación en las actividades de Fe Chile.");
      return;
    }

    setIsSubmitting(true);

    try {
      // 1. Prepare and Upload Calendar File directly to Storage
      toast.loading("Subiendo calendario de etapas a la nube...", { id: "upload-status" });
      const calUrlRes = await fetch("/api/public/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: calendarFile.name, type: calendarFile.type, formType: "project_postulation" })
      });
      const calUrlData = await calUrlRes.json();
      if (!calUrlRes.ok || !calUrlData.ok) {
        throw new Error(calUrlData.message || "Error al preparar subida de calendario.");
      }

      const calPutRes = await fetch(calUrlData.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": calendarFile.type },
        body: calendarFile
      });
      if (!calPutRes.ok) {
        throw new Error("No se pudo transferir el calendario al servidor de almacenamiento.");
      }

      // 2. Prepare and Upload Cost File directly to Storage
      toast.loading("Subiendo ficha de costos a la nube...", { id: "upload-status" });
      const costUrlRes = await fetch("/api/public/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: costFile.name, type: costFile.type, formType: "project_postulation" })
      });
      const costUrlData = await costUrlRes.json();
      if (!costUrlRes.ok || !costUrlData.ok) {
        throw new Error(costUrlData.message || "Error al preparar subida de costos.");
      }

      const costPutRes = await fetch(costUrlData.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": costFile.type },
        body: costFile
      });
      if (!costPutRes.ok) {
        throw new Error("No se pudo transferir la ficha de costos al servidor de almacenamiento.");
      }

      toast.loading("Registrando propuesta de proyecto...", { id: "upload-status" });

      // 3. Register postulation submission with public cloud file URLs
      const response = await fetch("/api/public/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          formType: "project_postulation",
          data: {
            ministry_name: ministryName,
            leader_name: leaderName,
            phone,
            project_description: projectDescription,
            project_objectives: projectObjectives,
            mission_contribution: missionContribution,
            agreement,
          },
          files: [
            {
              name: `calendario_${calendarFile.name}`,
              size: calendarFile.size,
              type: calendarFile.type,
              content: calUrlData.publicUrl
            },
            {
              name: `costos_${costFile.name}`,
              size: costFile.size,
              type: costFile.type,
              content: costUrlData.publicUrl
            }
          ],
        }),
      });

      toast.dismiss("upload-status");

      let result;
      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        result = await response.json();
      } else {
        throw new Error(`Error en el servidor al registrar el formulario (${response.status}).`);
      }

      if (!response.ok || !result.ok) {
        throw new Error(result.message || "Error al enviar la postulación.");
      }

      toast.success("¡Postulación enviada exitosamente!", {
        description: "El proyecto se ha registrado en el sistema de Fe Chile.",
      });

      setTimeout(() => {
        router.push("/publico");
      }, 1500);
    } catch (err) {
      toast.dismiss("upload-status");
      const msg = err instanceof Error ? err.message : "Error al procesar la postulación.";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
      <div className="mb-6 flex items-center">
        <Button asChild variant="ghost" size="sm" className="rounded-full gap-1.5 font-bold uppercase tracking-wider text-xs">
          <Link href="/publico">
            <ArrowLeft className="h-4 w-4" /> Volver al portal
          </Link>
        </Button>
      </div>

      <Card className="border-border bg-card/65 shadow-xl shadow-primary/5">
        <CardHeader className="space-y-3 pb-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 p-3 text-emerald-900 dark:bg-emerald-900/30 dark:text-emerald-300">
            <Lightbulb className="h-6 w-6" />
          </div>
          <div>
            <CardTitle className="text-2xl font-black text-foreground">
              Postulación para Proyectos
            </CardTitle>
            <CardDescription className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
              Fondo y Acompañamiento - Fe Chile
            </CardDescription>
          </div>
          <div className="text-xs leading-relaxed text-muted-foreground">
            Presenta tu proyecto describiendo detalladamente su ejecución, objetivos y contribución a la gran comisión. Carga las fichas necesarias para la evaluación técnica.
          </div>
        </CardHeader>
        <CardContent>
          <form className="space-y-5" onSubmit={handleSubmit}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="ministryName" className="font-bold">
                  Nombre del Ministerio <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="ministryName"
                  placeholder="Nombre de tu ministerio de apoyo"
                  required
                  value={ministryName}
                  onChange={(e) => setMinistryName(e.target.value)}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="leaderName" className="font-bold">
                  Líder del Ministerio <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="leaderName"
                  placeholder="Nombre y apellido"
                  required
                  value={leaderName}
                  onChange={(e) => setLeaderName(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="phone" className="font-bold">
                Número Telefónico <span className="text-destructive">*</span>
              </Label>
              <Input
                id="phone"
                placeholder="+56 9 1234 5678"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="desc" className="font-bold">
                Descripción detallada del Proyecto <span className="text-destructive">*</span>
              </Label>
              <textarea
                id="desc"
                rows={4}
                required
                placeholder="Proporcione una descripción del proyecto para el cual está requiriendo apoyo..."
                value={projectDescription}
                onChange={(e) => setProjectDescription(e.target.value)}
                className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="objectives" className="font-bold">
                Objetivos del Proyecto <span className="text-destructive">*</span>
              </Label>
              <textarea
                id="objectives"
                rows={4}
                required
                placeholder="Detalla los objetivos a corto y mediano plazo..."
                value={projectObjectives}
                onChange={(e) => setProjectObjectives(e.target.value)}
                className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="contrib" className="font-bold">
                Contribución al cumplimiento de la misión <span className="text-destructive">*</span>
              </Label>
              <textarea
                id="contrib"
                rows={4}
                required
                placeholder="Ejemplo: a través de estudios bíblicos, desarrollo social, entre otros..."
                value={missionContribution}
                onChange={(e) => setMissionContribution(e.target.value)}
                className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>

            {/* Calendar File */}
            <div className="grid gap-2">
              <Label className="font-bold">
                Calendario de Etapas del Proyecto <span className="text-destructive">*</span>
              </Label>
              <span className="text-xs text-muted-foreground">
                Diseñe un calendario que contemple las fechas de inicio, hitos y finalización de cada etapa (máx 5 MB).
              </span>

              {calendarFile ? (
                <div className="flex items-center justify-between rounded-xl border border-border/80 bg-muted/30 p-2 text-xs">
                  <div className="flex items-center gap-2">
                    <FileCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span className="font-semibold text-foreground truncate max-w-[200px]">
                      {calendarFile.name.replace("calendario_", "")}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      ({(calendarFile.size / (1024 * 1024)).toFixed(2)} MB)
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-destructive hover:bg-destructive/10 rounded-full"
                    onClick={() => setCalendarFile(null)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ) : (
                <div className="relative flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-6 text-center transition-colors hover:bg-muted/30">
                  <Input
                    type="file"
                    accept="image/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                    onChange={handleCalendarUpload}
                    className="absolute inset-0 cursor-pointer opacity-0"
                  />
                  <Upload className="h-6 w-6 text-muted-foreground mb-2" />
                  <span className="text-xs font-bold text-foreground">
                    Subir archivo del Calendario
                  </span>
                  <span className="text-[10px] text-muted-foreground mt-0.5">
                    Formatos: PNG, JPG, Word, Excel, PDF.
                  </span>
                </div>
              )}
            </div>

            {/* Cost sheet */}
            <div className="grid gap-2">
              <Label className="font-bold">
                Ficha de Costos Desglosados <span className="text-destructive">*</span>
              </Label>
              <span className="text-xs text-muted-foreground">
                Sube la ficha con costos desglosados por etapa y costo total del proyecto (máx 5 MB).
              </span>

              {costFile ? (
                <div className="flex items-center justify-between rounded-xl border border-border/80 bg-muted/30 p-2 text-xs">
                  <div className="flex items-center gap-2">
                    <FileCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span className="font-semibold text-foreground truncate max-w-[200px]">
                      {costFile.name.replace("costos_", "")}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      ({(costFile.size / (1024 * 1024)).toFixed(2)} MB)
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-destructive hover:bg-destructive/10 rounded-full"
                    onClick={() => setCostFile(null)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ) : (
                <div className="relative flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-6 text-center transition-colors hover:bg-muted/30">
                  <Input
                    type="file"
                    accept="image/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                    onChange={handleCostUpload}
                    className="absolute inset-0 cursor-pointer opacity-0"
                  />
                  <Upload className="h-6 w-6 text-muted-foreground mb-2" />
                  <span className="text-xs font-bold text-foreground">
                    Subir Ficha de Costos
                  </span>
                  <span className="text-[10px] text-muted-foreground mt-0.5">
                    Formatos: PNG, JPG, Word, Excel, PDF.
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-start space-x-3 rounded-2xl border border-border bg-muted/30 p-4">
              <Checkbox
                id="agreement"
                checked={agreement}
                onCheckedChange={(checked) => setAgreement(checked === true)}
                className="mt-1"
              />
              <div className="grid gap-1">
                <Label
                  htmlFor="agreement"
                  className="text-xs font-bold leading-normal text-foreground cursor-pointer select-none"
                >
                  Compromiso de Participación
                </Label>
                <p className="text-[11px] leading-normal text-muted-foreground">
                  Reconozco y acepto que tanto yo como el ministerio de apoyo que represento, participaremos activamente en las actividades que Fe Chile llevará a cabo este 2025/2026. Entiendo que es una oportunidad de crecimiento y comunión.
                </p>
              </div>
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-full font-bold uppercase tracking-wider py-6"
            >
              {isSubmitting ? "Enviando Postulación..." : "Enviar Postulación del Proyecto"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
