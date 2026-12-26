"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { WhatsAppLink } from "@/components/store/whatsapp";

/** En el celular se corre mientras se baja por la página, para no tapar precios ni texto. En el carrito va en el flujo. */
export function WhatsAppFloat({ number, text }: { number: string; text: string }) {
  const path = usePathname();
  const [away, setAway] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 8) return;
      setAway(y > last && y > 120);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  // La ficha y el pedido ya tienen su propio botón de WhatsApp.
  if (path.startsWith("/producto/") || path.startsWith("/pedido")) return null;
  const inline = path.startsWith("/carrito");
  return (
    <aside aria-label="Contacto por WhatsApp" className={inline ? "shell flex justify-end pb-6" : `fixed right-4 bottom-[calc(1rem+var(--hud))] z-30 transition-[translate,visibility] duration-200 md:right-6 md:bottom-[calc(1.5rem+var(--hud))] ${away ? "max-md:invisible max-md:translate-x-24" : ""}`}>
      <WhatsAppLink number={number} text={text} className="flex size-13 items-center justify-center rounded-full bg-ink text-on-ink outline-1 outline-paper transition-colors hover:bg-graphite [&>svg]:size-7">
        <span className="sr-only">Escribinos por WhatsApp</span>
      </WhatsAppLink>
    </aside>
  );
}
