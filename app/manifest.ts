import type { MetadataRoute } from "next";
import { getSettings } from "@/lib/catalog";

export const revalidate = 60;

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const s = await getSettings();
  return {
    name: s.brand_name, short_name: s.brand_name.slice(0, 12), description: s.seo_description || s.hero_subtitle, lang: "es-AR", start_url: "/", display: "minimal-ui",
    background_color: s.color_paper, theme_color: s.color_ink, icons: [{ src: s.favicon_url || "/icon.svg", sizes: "any" }],
  };
}
