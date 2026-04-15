import type { Metadata, Viewport } from "next";
import { Bitter, Nunito, Geist } from "next/font/google";
import "./globals.css";
import { SyncAgent } from "@/components/sync-agent";
import { cn } from "@/lib/utils";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

const displayFont = Bitter({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const bodyFont = Nunito({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "700", "800"],
});

export const metadata: Metadata = {
  title: "Fe Chile - App Ministerios de Apoyo",
  description: "Diagnostico integral para ministerios de apoyo",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  minimumScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={cn("h-full", "antialiased", displayFont.variable, bodyFont.variable, "font-sans", geist.variable)}
    >
      <body className="min-h-full flex flex-col">
        <SyncAgent />
        {children}
      </body>
    </html>
  );
}
