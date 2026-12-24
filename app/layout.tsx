import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import type { CSSProperties } from "react";
import { getSettings } from "@/lib/catalog";
import { siteUrl } from "@/lib/env";
import { readableOn } from "@/lib/format";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const title = s.seo_title || `${s.brand_name}${s.tagline ? ` | ${s.tagline}` : ""}`;
  const description = s.seo_description || s.hero_subtitle || `Tienda online de ${s.brand_name}.`;
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: title, template: `%s | ${s.brand_name}` },
    description,
    applicationName: s.brand_name,
    icons: { icon: s.favicon_url || "/icon.svg" },
    openGraph: { type: "website", locale: "es_AR", siteName: s.brand_name, title, description, images: s.hero_image_url ? [s.hero_image_url] : undefined },
    twitter: { card: "summary_large_image" },
    formatDetection: { telephone: false },
  };
}
export async function generateViewport(): Promise<Viewport> {
  return { themeColor: (await getSettings()).color_ink, width: "device-width", initialScale: 1 };
}

/** El plan gratuito de Netlify muestra un cartel fijo abajo a la derecha: se le reserva lugar para que no tape botones. */
const HUD = { "--hud": process.env.HOSTING === "netlify" ? "4rem" : "0px" } as CSSProperties;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  const theme = {
    "--ink": s.color_ink, "--paper": s.color_paper, "--accent": s.color_accent,
    "--on-accent": readableOn(s.color_accent), "--on-ink": readableOn(s.color_ink),
  } as CSSProperties;
  return (
    <html lang="es-AR" className={archivo.variable} style={{ ...theme, ...HUD }}>
      <body>{children}</body>
    </html>
  );
}
