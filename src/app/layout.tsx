import type { Metadata } from "next";
import { Bitter, Nunito } from "next/font/google";
import "./globals.css";
import { SyncAgent } from "@/components/sync-agent";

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
  title: "App Ministerios MVP",
  description: "Diagnostico integral para ministerios de apoyo",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${displayFont.variable} ${bodyFont.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <SyncAgent />
        {children}
      </body>
    </html>
  );
}
