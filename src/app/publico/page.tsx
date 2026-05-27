import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Store, UserPlus, Lightbulb, ArrowRight, ClipboardCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function PublicPage() {
  const forms = [
    {
      href: "/publico/stand",
      title: "Inscripción Stand Ministerios",
      description: "6° Encuentro Nacional Fe Chile",
      details: "Solicita tu espacio liberado para dar a conocer tu labor en la Feria de Ministerios de Apoyo. Incluye la confirmación para el Workshop y carga de comprobante.",
      icon: Store,
      badge: "Evento 2025/2026",
      badgeColor: "bg-amber-100 text-amber-900 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300",
      cta: "Comenzar Inscripción",
      visible: false, // Oculto temporalmente hasta que se acerque la fecha del evento
    },
    {
      href: "/publico/registro",
      title: "Nuevo Ministerio de Apoyo",
      description: "Registro de Cooperación",
      details: "Registra tu ministerio en nuestra red nacional para coordinar esfuerzos. Cuéntanos sobre su concepto, ubicación y misión para construir juntos.",
      icon: UserPlus,
      badge: "Registro Permanente",
      badgeColor: "bg-sky-100 text-sky-900 border-sky-200 dark:bg-sky-900/30 dark:text-sky-300",
      cta: "Registrar Ministerio",
    },
    {
      href: "/publico/proyecto",
      title: "Postulación de Proyectos",
      description: "Fondo y Acompañamiento",
      details: "Presenta el plan detallado de tu proyecto. Sube el calendario de etapas, el desglose de ficha de costos y únete a las actividades nacionales.",
      icon: Lightbulb,
      badge: "Convocatoria Abierta",
      badgeColor: "bg-emerald-100 text-emerald-900 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300",
      cta: "Postular Proyecto",
    },
  ];

  const visibleForms = forms.filter((form) => form.visible !== false);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="text-center space-y-4 max-w-2xl mx-auto mb-12">
        <Badge className="rounded-full bg-primary/10 px-3 py-1 text-xs font-extrabold uppercase tracking-[0.15em] text-primary">
          Formularios de Gestión y Vinculación
        </Badge>
        <h1 className="text-3xl font-black tracking-tight text-foreground sm:text-4xl md:text-5xl">
          Portal de Formularios
        </h1>
        <p className="text-base text-muted-foreground sm:text-lg">
          Selecciona el trámite o registro que deseas realizar con Fe Chile. Hemos simplificado
          los antiguos formularios de Google para ofrecerte una experiencia rápida, intuitiva y directa.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {visibleForms.map((form, idx) => {
          const Icon = form.icon;
          return (
            <Card
              key={idx}
              className="group relative flex flex-col justify-between overflow-hidden border-border bg-card/65 transition-all duration-300 hover:-translate-y-1 hover:border-primary/20 hover:shadow-xl hover:shadow-primary/5"
            >
              <CardHeader className="space-y-3 pb-4">
                <div className="flex items-center justify-between">
                  <div className="rounded-2xl bg-primary/10 p-3 text-primary transition-colors group-hover:bg-primary/15">
                    <Icon className="h-6 w-6" />
                  </div>
                  <Badge variant="outline" className={`rounded-full border text-[10px] font-bold ${form.badgeColor}`}>
                    {form.badge}
                  </Badge>
                </div>
                <div>
                  <CardTitle className="text-xl font-bold tracking-tight text-foreground">
                    {form.title}
                  </CardTitle>
                  <CardDescription className="text-sm font-semibold text-primary">
                    {form.description}
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between space-y-6 pt-0">
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {form.details}
                </p>
                <Button
                  asChild
                  className="w-full rounded-full font-bold uppercase tracking-wider text-xs py-5 transition-transform group-hover:scale-[1.02]"
                >
                  <Link href={form.href} className="flex items-center justify-center gap-1.5">
                    {form.cta}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="mt-12 border-border/80 bg-muted/40 p-4 sm:p-6 rounded-3xl">
        <CardContent className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6 pt-0">
          <div className="rounded-2xl bg-primary/10 p-3 text-primary">
            <ClipboardCheck className="h-6 w-6" />
          </div>
          <div className="space-y-1 text-center sm:text-left">
            <h4 className="text-sm font-bold text-foreground">Proceso 100% Digital y Seguro</h4>
            <p className="text-xs text-muted-foreground">
              Al enviar tu formulario, la información se guardará directamente en nuestros sistemas,
              facilitando el procesamiento de datos por parte de los coordinadores y reduciendo los tiempos de respuesta.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
