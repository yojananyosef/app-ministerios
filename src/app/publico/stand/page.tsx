"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Store, ArrowLeft, Upload, FileCheck, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Link from "next/link";

type FileAttachment = {
  name: string;
  size: number;
  type: string;
  content: string; // Base64
};

export default function StandInscriptionPage() {
  const router = useRouter();
  const [ministry, setMinistry] = useState("");
  const [managerName, setManagerName] = useState("");
  const [helperName, setHelperName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [workshopAttendance, setWorkshopAttendance] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files;
    if (!selectedFiles) return;

    const currentFilesCount = files.length;
    const newFilesCount = selectedFiles.length;

    if (currentFilesCount + newFilesCount > 5) {
      toast.error("Solo puedes subir un máximo de 5 archivos en total.");
      return;
    }

    const processedFiles: File[] = [...files];

    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i];

      // With direct Cloud Storage, we can safely allow up to 10 MB per file
      if (file.size > 10 * 1024 * 1024) {
        toast.warning(`El archivo "${file.name}" supera el límite de 10 MB.`);
        continue;
      }

      processedFiles.push(file);
    }

    setFiles(processedFiles);
    toast.success("Comprobante(s) cargado(s) localmente.");
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!ministry || !managerName || !phone || !email || !workshopAttendance) {
      toast.error("Por favor, completa todos los campos obligatorios.");
      return;
    }

    if (files.length === 0) {
      toast.error("Debes adjuntar al menos un comprobante de pago de inscritos.");
      return;
    }

    setIsSubmitting(true);

    try {
      const uploadedFiles = [];

      // Upload each file directly to Supabase Storage using pre-signed URLs
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        toast.loading(`Subiendo comprobante ${i + 1} de ${files.length}...`, { id: "upload-status" });

        const urlRes = await fetch("/api/public/upload-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: file.name, type: file.type, formType: "stand_inscription" })
        });
        const urlData = await urlRes.json();
        if (!urlRes.ok || !urlData.ok) {
          throw new Error(urlData.message || `Error al preparar subida de ${file.name}`);
        }

        const putRes = await fetch(urlData.uploadUrl, {
          method: "PUT",
          headers: { "Content-Type": file.type },
          body: file
        });
        if (!putRes.ok) {
          throw new Error(`No se pudo transferir el archivo ${file.name} al servidor.`);
        }

        uploadedFiles.push({
          name: file.name,
          size: file.size,
          type: file.type,
          content: urlData.publicUrl
        });
      }

      toast.loading("Registrando inscripción del stand...", { id: "upload-status" });

      const response = await fetch("/api/public/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          formType: "stand_inscription",
          data: {
            ministry,
            manager_name: managerName,
            helper_name: helperName,
            phone,
            email,
            workshop_attendance: workshopAttendance,
          },
          files: uploadedFiles,
        }),
      });

      toast.dismiss("upload-status");

      let result;
      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        result = await response.json();
      } else {
        throw new Error(`Error en el servidor al registrar el stand (${response.status}).`);
      }

      if (!response.ok || !result.ok) {
        throw new Error(result.message || "Error al enviar la inscripción.");
      }

      toast.success("¡Inscripción enviada exitosamente!", {
        description: "Tu stand ha quedado registrado para el encuentro.",
      });

      // Redirect to main portal
      setTimeout(() => {
        router.push("/publico");
      }, 1500);
    } catch (err) {
      toast.dismiss("upload-status");
      const msg = err instanceof Error ? err.message : "Error inesperado al procesar inscripción.";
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
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 p-3 text-amber-900 dark:bg-amber-900/30 dark:text-amber-300">
            <Store className="h-6 w-6" />
          </div>
          <div>
            <CardTitle className="text-2xl font-black text-foreground">
              Inscripción Stand Ministerios de Apoyo
            </CardTitle>
            <CardDescription className="text-sm font-semibold text-amber-700 dark:text-amber-400">
              6° Encuentro de Fe Chile
            </CardDescription>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 text-xs leading-relaxed text-amber-900 dark:border-amber-900/30 dark:bg-amber-950/20 dark:text-amber-300">
            <strong>Importante:</strong> El valor del stand está liberado únicamente para ministerios de apoyo contactados por Fe Chile. Cada ministerio debe contar con mínimo 1 persona a cargo, quien costea su inscripción al Encuentro.
          </div>
        </CardHeader>
        <CardContent>
          <form className="space-y-5" onSubmit={handleSubmit}>
            <div className="grid gap-2">
              <Label htmlFor="ministry" className="font-bold">
                Ministerio de Apoyo <span className="text-destructive">*</span>
              </Label>
              <Input
                id="ministry"
                placeholder="Nombre oficial de tu ministerio"
                required
                value={ministry}
                onChange={(e) => setMinistry(e.target.value)}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="manager" className="font-bold">
                  Nombre Encargado del Stand <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="manager"
                  placeholder="Nombre y apellido"
                  required
                  value={managerName}
                  onChange={(e) => setManagerName(e.target.value)}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="helper" className="font-bold">
                  Nombre Ayudante del Stand
                </Label>
                <Input
                  id="helper"
                  placeholder="Nombre y apellido (opcional)"
                  value={helperName}
                  onChange={(e) => setHelperName(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="phone" className="font-bold">
                  Teléfono de Contacto <span className="text-destructive">*</span>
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
                <Label htmlFor="email" className="font-bold">
                  Correo Electrónico <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="email"
                  placeholder="ejemplo@correo.com"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="workshop" className="font-bold">
                Confirma asistencia al Workshop <span className="text-destructive">*</span>
              </Label>
              <span className="text-xs text-muted-foreground">
                Jueves 20/11 (10 a 17 hrs) y Viernes 21/11 (10 a 13 hrs) en Temuco.
              </span>
              <Select value={workshopAttendance} onValueChange={setWorkshopAttendance}>
                <SelectTrigger id="workshop" className="w-full">
                  <SelectValue placeholder="Selecciona una opción" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Confirmo asistencia">Confirmo asistencia al Workshop</SelectItem>
                  <SelectItem value="No podré participar">No podré participar</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2.5">
              <Label className="font-bold">
                Comprobante de Pago de Inscritos <span className="text-destructive">*</span>
              </Label>
              <span className="text-xs text-muted-foreground">
                Adjunta hasta 5 archivos de comprobante (PDF o imagen, recomendado máx 5 MB c/u).
              </span>

              <div className="relative flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-8 text-center transition-colors hover:bg-muted/30">
                <Input
                  type="file"
                  multiple
                  accept="image/*,application/pdf"
                  onChange={handleFileChange}
                  className="absolute inset-0 cursor-pointer opacity-0"
                />
                <Upload className="h-8 w-8 text-muted-foreground mb-3" />
                <span className="text-sm font-bold text-foreground">
                  Seleccionar archivos o arrastrar aquí
                </span>
                <span className="text-xs text-muted-foreground mt-1">
                  Formatos aceptados: PNG, JPG, PDF.
                </span>
              </div>

              {files.length > 0 && (
                <div className="mt-3 rounded-2xl border border-border bg-muted/40 p-3 space-y-2">
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    Archivos cargados ({files.length}/5)
                  </p>
                  {files.map((file, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between rounded-xl border border-border/80 bg-card p-2 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <FileCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span className="font-semibold text-foreground truncate max-w-[200px]">
                          {file.name}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          ({(file.size / (1024 * 1024)).toFixed(2)} MB)
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:bg-destructive/10 rounded-full"
                        onClick={() => removeFile(idx)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-full font-bold uppercase tracking-wider py-6"
            >
              {isSubmitting ? "Enviando Inscripción..." : "Confirmar e Inscribirse"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
