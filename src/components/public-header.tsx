"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Store, UserPlus, Lightbulb, Menu, X, ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

export function PublicHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const links = [
    {
      href: "/publico/stand",
      label: "Inscripción Stand",
      icon: Store,
      visible: false, // Oculto temporalmente hasta que se acerque la fecha del evento
    },
    {
      href: "/publico/registro",
      label: "Nuevo Ministerio",
      icon: UserPlus,
    },
    {
      href: "/publico/proyecto",
      label: "Postular Proyecto",
      icon: Lightbulb,
    },
  ];

  const visibleLinks = links.filter((link) => link.visible !== false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-background/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link
          href="/publico"
          className="flex items-center gap-2 text-lg font-black tracking-tight text-foreground transition-opacity hover:opacity-90"
        >
          <img
            src="/fe-chile-logo.png"
            alt="Fe Chile"
            className="h-8 w-8 rounded-full border border-border bg-white p-0.5"
          />
          <span className="hidden sm:inline">Fe Chile - Formularios</span>
          <span className="inline sm:hidden">Fe Chile</span>
        </Link>

        {/* Mobile menu button */}
        <button
          onClick={() => setMenuOpen((v) => !v)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-background text-foreground md:hidden hover:bg-muted"
          aria-label="Abrir menú"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>

        {/* Desktop navigation */}
        <nav className="hidden md:flex md:items-center md:gap-1.5">
          {visibleLinks.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;
            return (
              <Button
                key={link.href}
                asChild
                variant={isActive ? "secondary" : "ghost"}
                size="sm"
                className={cn(
                  "rounded-full font-bold transition-all text-xs uppercase tracking-wider",
                  isActive && "bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary"
                )}
              >
                <Link href={link.href} className="flex items-center gap-1.5">
                  <Icon className="h-3.5 w-3.5" />
                  {link.label}
                </Link>
              </Button>
            );
          })}
          <div className="ml-2 pl-2 border-l border-border h-4" />
          <Button asChild variant="outline" size="sm" className="rounded-full font-bold text-xs uppercase tracking-wider">
            <Link href="/" className="flex items-center gap-1">
              <ArrowLeft className="h-3 w-3" /> Volver
            </Link>
          </Button>
        </nav>
      </div>

      {/* Mobile navigation menu */}
      {menuOpen && (
        <div className="border-b border-border bg-background px-4 py-3 md:hidden animate-in slide-in-from-top duration-200">
          <div className="flex flex-col gap-2">
            {visibleLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold transition-all",
                    isActive
                      ? "bg-primary/10 text-primary font-bold"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {link.label}
                </Link>
              );
            })}
            <div className="my-1 border-t border-border" />
            <Link
              href="/"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
              Volver al inicio
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
