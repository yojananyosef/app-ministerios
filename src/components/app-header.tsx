"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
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
    <header className="sticky top-0 z-20 border-b border-black/10 bg-white/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="text-lg font-black tracking-tight text-slate-900">
          App Ministerios
        </Link>
        <nav className="flex items-center gap-3 text-sm font-semibold text-slate-700">
          <Link href="/encuesta" className="hover:text-slate-950">
            Encuesta
          </Link>
          <Link href="/resultado" className="hover:text-slate-950">
            Resultado
          </Link>
          {session?.role === "leader" && (
            <Link href="/lider" className="hover:text-slate-950">
              Panel Lider
            </Link>
          )}
          {session?.role === "admin" && (
            <Link href="/admin" className="hover:text-slate-950">
              Dashboard
            </Link>
          )}
          {session && (
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-full bg-slate-900 px-3 py-1.5 text-xs font-bold text-white"
            >
              Cerrar sesion
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}