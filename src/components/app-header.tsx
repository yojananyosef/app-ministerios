"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { clearSession } from "@/lib/storage";
import { useServerSession } from "@/lib/use-server-session";

import { useState } from "react";

export function AppHeader() {
  const router = useRouter();
  const { session } = useServerSession();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    clearSession();
    router.push("/acceso");
  };

  const navButtons = (
    <>
      <Button asChild variant="ghost" size="sm">
        <Link href="/publico">Formularios</Link>
      </Button>
      {(session?.role === "leader" || session?.role === "member") && (
        <>
          <Button asChild variant="ghost" size="sm">
            <Link href="/encuesta">Encuesta</Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href="/resultado">Resultado</Link>
          </Button>
        </>
      )}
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
    </>
  );

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 text-lg font-black tracking-tight text-foreground"
        >
          <img
            src="/fe-chile-logo.png"
            alt="Fe Chile"
            className="h-8 w-8 rounded-full border border-border bg-white p-0.5"
          />
          <span>App Ministerios</span>
        </Link>

        <button
          onClick={() => setMenuOpen((v) => !v)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-background text-foreground md:hidden"
          aria-label="Abrir menú"
          aria-expanded={menuOpen}
        >
          <span className="text-xl">{menuOpen ? "×" : "☰"}</span>
        </button>

        <nav
          className={`text-sm font-semibold md:flex md:items-center md:gap-2 ${
            menuOpen ? "block w-full pt-3 pb-2" : "hidden"
          } md:block md:w-auto`}
        >
          <div className="flex flex-col gap-2 md:flex-row md:items-center">
            {navButtons}
          </div>
        </nav>
      </div>
    </header>
  );
}
