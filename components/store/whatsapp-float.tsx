"use client";
import { usePathname } from "next/navigation";
import { WhatsAppLink } from "@/components/store/whatsapp";

/** En el carrito y el pedido va en el flujo de la página para no tapar los controles de compra. */
export function WhatsAppFloat({ number, text }: { number: string; text: string }) {
  const path = usePathname();
  if (path.startsWith("/producto/")) return null; // la ficha ya tiene su propio botón de consulta
  const inline = path.startsWith("/carrito") || path.startsWith("/pedido");
  return (
    <aside aria-label="Contacto por WhatsApp" className={inline ? "shell flex justify-end pb-6" : "fixed right-4 bottom-[calc(1rem+var(--hud))] z-30 md:right-6 md:bottom-[calc(1.5rem+var(--hud))]"}>
      <WhatsAppLink number={number} text={text} className="flex size-13 items-center justify-center rounded-full bg-ink text-on-ink outline-1 outline-paper transition-colors hover:bg-graphite [&>svg]:size-7">
        <span className="sr-only">Escribinos por WhatsApp</span>
      </WhatsAppLink>
    </aside>
  );
}
