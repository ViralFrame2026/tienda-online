"use client";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

export type GalleryImage = { id: string; url: string; alt: string; color_id: string | null };
const arrow = "grid size-11 place-items-center rounded-ui bg-paper text-ink hover:bg-ink hover:text-on-ink";

/** target cambia de identidad cuando el selector de color pide mostrar una foto. */
export function Gallery({ images, name, target }: { images: GalleryImage[]; name: string; target: { index: number } | null }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const many = images.length > 1;

  const goTo = (i: number) => {
    const t = track.current;
    if (t) t.scrollTo({ left: ((i + images.length) % images.length) * t.clientWidth });
  };
  useEffect(() => {
    const t = track.current;
    if (target && t) t.scrollTo({ left: target.index * t.clientWidth });
  }, [target]);

  if (!images.length) return <div className="grid aspect-4/5 place-items-center rounded-ui bg-mist text-graphite">Sin foto por ahora</div>;
  const alt = (i: number) => images[i]!.alt || `${name}, foto ${i + 1}`;
  return (
    <section aria-label={`Fotos de ${name}`} className={`grid gap-2 lg:gap-3 ${many ? "lg:grid-cols-[4.5rem_1fr]" : ""}`}>
      <div className="relative lg:order-last" onKeyDown={(e) => {
        if (!many || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
        e.preventDefault();
        goTo(index + (e.key === "ArrowRight" ? 1 : -1));
      }}>
        <div ref={track} onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
          className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-ui motion-safe:scroll-smooth">
          {images.map((img, i) => (
            <button key={img.id} type="button" onClick={() => setZoom(true)} aria-label={`Ampliar foto ${i + 1} de ${images.length}: ${alt(i)}`} tabIndex={i === index ? 0 : -1}
              className="relative aspect-4/5 w-full shrink-0 max-md:aspect-auto max-md:h-[52svh] max-md:min-h-72 cursor-zoom-in snap-center bg-mist focus-visible:-outline-offset-4">
              <Image src={img.url} alt="" fill sizes="(min-width: 64rem) 50vw, (min-width: 48rem) 52vw, 100vw" preload={i === 0} fetchPriority={i === 0 ? "high" : undefined} className="object-cover" />
            </button>
          ))}
        </div>
        {many && (
          <div className="absolute right-3 bottom-3 flex items-center gap-1">
            <span className="nums mr-1 rounded-ui bg-paper px-2 py-1 text-sm font-semibold" role="status"><span className="sr-only">Foto </span>{index + 1}<span aria-hidden>/</span><span className="sr-only"> de </span>{images.length}</span>
            <button type="button" onClick={() => goTo(index - 1)} aria-label="Foto anterior" className={arrow}><ChevronLeft aria-hidden className="size-5" /></button>
            <button type="button" onClick={() => goTo(index + 1)} aria-label="Foto siguiente" className={arrow}><ChevronRight aria-hidden className="size-5" /></button>
          </div>
        )}
      </div>
      {many && (
        <ul className="no-scrollbar flex gap-2 overflow-x-auto max-md:hidden lg:flex-col lg:overflow-visible">
          {images.map((img, i) => (
            <li key={img.id}>
              <button type="button" onClick={() => goTo(i)} aria-label={`Ver foto ${i + 1}`} aria-current={i === index || undefined}
                className="relative block aspect-4/5 w-18 overflow-hidden rounded-ui bg-mist outline-ink aria-[current=true]:outline-2 aria-[current=true]:-outline-offset-2">
                <Image src={img.url} alt="" fill sizes="4.5rem" className={`object-cover ${i === index ? "" : "opacity-70 hover:opacity-100"}`} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {zoom && <Lightbox images={images} alt={alt} start={index} name={name} onClose={(i) => { setZoom(false); goTo(i); }} />}
    </section>
  );
}

function Lightbox({ images, alt, start, name, onClose }: { images: GalleryImage[]; alt: (i: number) => string; start: number; name: string; onClose: (index: number) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(start);
  const [big, setBig] = useState(false);
  const many = images.length > 1;

  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = ""; };
  }, []);
  useEffect(() => { // al ampliar, empieza centrada
    const a = area.current;
    if (a && big) a.scrollTo(Math.max(0, (a.scrollWidth - a.clientWidth) / 2), Math.max(0, (a.scrollHeight - a.clientHeight) / 3));
  }, [big, index]);

  const go = (i: number) => { setIndex((i + images.length) % images.length); setBig(false); };
  return (
    <dialog ref={ref} aria-label={`Fotos ampliadas de ${name}`} onClose={() => onClose(index)}
      onKeyDown={(e) => { if (many && !big && (e.key === "ArrowRight" || e.key === "ArrowLeft")) { e.preventDefault(); go(index + (e.key === "ArrowRight" ? 1 : -1)); } }}
      className="dialog-pop m-0 h-dvh max-h-none w-screen max-w-none bg-paper p-0 text-ink">
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-line py-2 pr-2 pl-5">
          <p className="nums text-sm font-semibold" role="status">Foto {index + 1} de {images.length}</p>
          <div className="flex">
            <button type="button" onClick={() => setBig(!big)} aria-pressed={big} aria-label="Zoom" className="grid size-11 place-items-center rounded-ui hover:bg-mist">{big ? <ZoomOut aria-hidden className="size-5" /> : <ZoomIn aria-hidden className="size-5" />}</button>
            <button type="button" onClick={() => ref.current?.close()} aria-label="Cerrar" className="grid size-11 place-items-center rounded-ui hover:bg-mist"><X aria-hidden className="size-5" /></button>
          </div>
        </div>
        <div className="relative min-h-0 flex-1">
          <div ref={area} tabIndex={0} role="region" aria-label="Foto ampliada" className="size-full overflow-auto bg-mist focus-visible:-outline-offset-4">
            <div className={`relative mx-auto ${big ? "aspect-4/5 w-[220%] md:w-[120%]" : "size-full"}`} onClick={() => setBig(!big)}>
              <Image key={images[index]!.id} src={images[index]!.url} alt={alt(index)} fill sizes={big ? "(min-width: 48rem) 120vw, 220vw" : "100vw"} className={`object-contain ${big ? "cursor-zoom-out" : "cursor-zoom-in"}`} />
            </div>
          </div>
          {many && (
            <>
              <button type="button" onClick={() => go(index - 1)} aria-label="Foto anterior" className={`absolute top-1/2 left-3 ${arrow}`}><ChevronLeft aria-hidden className="size-5" /></button>
              <button type="button" onClick={() => go(index + 1)} aria-label="Foto siguiente" className={`absolute top-1/2 right-3 ${arrow}`}><ChevronRight aria-hidden className="size-5" /></button>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
