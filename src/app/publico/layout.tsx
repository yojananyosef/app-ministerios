import { Metadata } from "next";
import { PublicHeader } from "@/components/public-header";
import { Toaster } from "sonner";

export const metadata: Metadata = {
  title: "Formularios - Fe Chile",
  description: "Accede y envía tus solicitudes directamente a Fe Chile de forma rápida y sencilla.",
};

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen flex-col bg-background">
      {/* Background gradients similar to the landing page */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-92 w-92 rounded-full bg-sky-300/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 right-[-40px] h-92 w-92 rounded-full bg-emerald-200/25 blur-3xl" />
      
      <PublicHeader />
      
      <main className="relative flex-1">
        {children}
      </main>

      <footer className="border-t border-border/80 bg-muted/30 py-6 text-center text-xs text-muted-foreground">
        <p>© {new Date().getFullYear()} Fe Chile. Todos los derechos reservados.</p>
        <p className="mt-1">Desarrollado para una mirada clara y el crecimiento de los ministerios.</p>
      </footer>
      
      <Toaster position="top-right" richColors closeButton />
    </div>
  );
}
