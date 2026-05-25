"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { UserPlus, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from "next/link";

// We can import simple components or use default shadcn textareas.
// Wait, is Textarea component present? Let's check or write inline styled textarea if needed.
// Wait, let's verify if Textarea exists in src/components/ui/field.tsx or similar, or we can just render standard <textarea className="..."> styled with tailwind, or write a clean text area.
// Standard textareas are highly reliable. Let's make sure it is beautifully styled.

export default function NewMinistryRegistrationPage() {
  const router = useRouter();
  const [ministryName, setMinistryName] = useState("");
  const [leaderName, setLeaderName] = useState("");
  const [email, setEmail] = useState("");
  const [region, setRegion] = useState("");
  const [comuna, setComuna] = useState("");
  const [phone, setPhone] = useState("");
  const [conceptDefinition, setConceptDefinition] = useState("");
  const [ministryDescription, setMinistryDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !ministryName ||
      !leaderName ||
      !email ||
      !region ||
      !comuna ||
      !phone ||
      !conceptDefinition ||
      !ministryDescription
    ) {
      toast.error("Por favor, completa todos los campos obligatorios.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/public/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          formType: "new_ministry",
          data: {
            ministry_name: ministryName,
            leader_name: leaderName,
            email,
            region,
            comuna,
            phone,
            concept_definition: conceptDefinition,
            ministry_description: ministryDescription,
          },
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.ok) {
        throw new Error(result.message || "Error al enviar el registro.");
      }

      toast.success("¡Registro de ministerio enviado!", {
        description: "Evaluaremos tu información y nos pondremos en contacto pronto.",
      });

      setTimeout(() => {
        router.push("/publico");
      }, 1500);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Error al procesar el registro.";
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
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 p-3 text-sky-900 dark:bg-sky-900/30 dark:text-sky-300">
            <UserPlus className="h-6 w-6" />
          </div>
          <div>
            <CardTitle className="text-2xl font-black text-foreground">
              Formulario para Nuevos Ministerios
            </CardTitle>
            <CardDescription className="text-sm font-semibold text-sky-700 dark:text-sky-400">
              Registro y vinculación con la red Fe Chile
            </CardDescription>
          </div>
          <div className="text-xs leading-relaxed text-muted-foreground">
            Completa esta ficha para dar a conocer tu ministerio de apoyo. Queremos entender su propósito, la labor que realizan y cómo podemos colaborar de forma cercana en el reino.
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
                  placeholder="Ej: Ministerio Manos Extendidas"
                  required
                  value={ministryName}
                  onChange={(e) => setMinistryName(e.target.value)}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="leaderName" className="font-bold">
                  Nombre del Líder / Encargado <span className="text-destructive">*</span>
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

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="grid gap-2">
                <Label htmlFor="region" className="font-bold">
                  Región <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="region"
                  placeholder="Ej: Araucanía"
                  required
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="comuna" className="font-bold">
                  Comuna <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="comuna"
                  placeholder="Ej: Temuco"
                  required
                  value={comuna}
                  onChange={(e) => setComuna(e.target.value)}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="phone" className="font-bold">
                  Teléfono <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="phone"
                  placeholder="+56 9 9999 9999"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="email" className="font-bold">
                Correo Electrónico de Contacto <span className="text-destructive">*</span>
              </Label>
              <Input
                id="email"
                placeholder="ejemplo@ministerio.org"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="concept" className="font-bold">
                ¿Cómo definirías el concepto de un ministerio de apoyo y cuál consideras que es su función principal? <span className="text-destructive">*</span>
              </Label>
              <textarea
                id="concept"
                rows={4}
                required
                placeholder="Cuéntanos tu visión doctrinal o práctica de lo que significa un ministerio de apoyo..."
                value={conceptDefinition}
                onChange={(e) => setConceptDefinition(e.target.value)}
                className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="description" className="font-bold">
                ¿En qué consiste tu ministerio de apoyo y cuál es su función específica en la actualidad? <span className="text-destructive">*</span>
              </Label>
              <textarea
                id="description"
                rows={4}
                required
                placeholder="Describe brevemente las actividades principales, proyectos y beneficiarios directos..."
                value={ministryDescription}
                onChange={(e) => setMinistryDescription(e.target.value)}
                className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-full font-bold uppercase tracking-wider py-6"
            >
              {isSubmitting ? "Enviando Registro..." : "Registrar Ministerio"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
