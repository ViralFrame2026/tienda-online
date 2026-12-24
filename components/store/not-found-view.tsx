import Link from "next/link";
import { buttonClass } from "@/components/ui/button";

export const NotFoundView = () => (
  <div className="shell py-20 md:py-32">
    <h1 className="display max-w-4xl text-[clamp(2.5rem,8vw,6rem)]">Esta página no existe</h1>
    <p className="mt-6 max-w-prose text-lg text-graphite">Puede que el producto ya no esté publicado o que el enlace esté mal escrito.</p>
    <div className="mt-8 flex flex-wrap gap-3">
      <Link href="/productos" className={buttonClass({ size: "lg" })}>Ver productos</Link>
      <Link href="/" className={buttonClass({ size: "lg", variant: "outline" })}>Ir al inicio</Link>
    </div>
  </div>
);
