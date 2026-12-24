/** Esqueleto de carga de las secciones del catálogo. */
export default function CatalogLoading() {
  return (
    <div role="status" aria-label="Cargando" className="grid animate-pulse gap-4">
      <div className="h-8 w-56 rounded-ui bg-line" />
      <div className="mb-2 h-4 w-80 max-w-full rounded-ui bg-line" />
      <div className="rounded-ui border border-line bg-paper">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex items-center gap-4 border-b border-line p-4 last:border-0">
            <div className="size-12 rounded-ui bg-mist" /><div className="grid flex-1 gap-2"><div className="h-4 w-1/3 rounded-ui bg-mist" /><div className="h-3 w-1/4 rounded-ui bg-mist" /></div>
          </div>
        ))}
      </div>
    </div>
  );
}
