"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { clearSession } from "@/lib/storage";
import { useServerSession } from "@/lib/use-server-session";

export function AppHeader() {
  const router = useRouter();
  const { session } = useServerSession();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    clearSession();
    router.push("/acceso");
  };

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="text-lg font-black tracking-tight text-foreground">
          App Ministerios
        </Link>
        <nav className="flex items-center gap-2 text-sm font-semibold">
          <Button asChild variant="ghost" size="sm">
            <Link href="/encuesta">Encuesta</Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href="/resultado">Resultado</Link>
          </Button>
          {session?.role === "leader" && (
            <Button asChild variant="ghost" size="sm">
              <Link href="/lider">Panel Lider</Link>
            </Button>
          )}
          {session?.role === "admin" && (
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin">Dashboard</Link>
            </Button>
          )}
          {session && (
            <Button
              type="button"
              onClick={handleLogout}
              size="sm"
              className="rounded-full"
            >
              Cerrar sesion
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}