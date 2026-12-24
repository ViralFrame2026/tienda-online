const Bar = ({ className }: { className: string }) => <div className={`rounded-ui bg-mist ${className}`} />;

// Sin JavaScript, React no puede reemplazar este esqueleto por el contenido que llega después y queda oculto al final del body.
// Este CSS lo muestra en su lugar, antes del pie. Va en @layer theme porque [hidden] de Tailwind es !important dentro de una capa.
const NO_JS = `@layer theme {
  .listing-skeleton { display: none !important; }
  body { display: flex !important; flex-direction: column; }
  .store-frame { display: contents !important; }
  div[hidden][id^="S:"] { display: block !important; order: 1; }
  .store-footer { order: 2; }
}`;

export function ListingSkeleton() {
  return (
    <div className="listing-skeleton shell pt-3 pb-20" role="status">
      <noscript><style>{NO_JS}</style></noscript>
      <span className="sr-only">Cargando productos</span>
      <div aria-hidden className="motion-safe:animate-pulse">
        <Bar className="my-3 h-5 w-40" />
        <Bar className="mt-6 h-12 w-72 max-w-full" />
        <div className="mt-10 grid gap-x-10 lg:grid-cols-[14rem_1fr]">
          <Bar className="hidden h-96 lg:block" />
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-4">
            {Array.from({ length: 6 }, (_, i) => <div key={i}><Bar className="aspect-4/5" /><Bar className="mt-3 h-4 w-3/4" /><Bar className="mt-2 h-4 w-1/3" /></div>)}
          </div>
        </div>
      </div>
    </div>
  );
}
