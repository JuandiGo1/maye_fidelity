// Esqueletos de carga: mantienen el tamaño de lo que viene para que la pantalla no salte.

const Bloque = ({ className = "" }: { className?: string }) => <div aria-hidden="true" className={`skeleton ${className}`} />;

function Cargando({ children, etiqueta = "Cargando…" }: { children: React.ReactNode; etiqueta?: string }) {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">{etiqueta}</span>
      {children}
    </div>
  );
}

export function ListaClientesSkeleton() {
  return (
    <Cargando etiqueta="Cargando clientes…">
      <Bloque className="mt-3 h-4 w-24" />
      <div className="mt-3 overflow-hidden rounded-3xl border border-beige bg-white">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex items-center gap-3 border-b border-beige px-4 py-4 last:border-b-0">
            <Bloque className="h-5 w-1/3" />
            <Bloque className="hidden h-5 w-24 md:block" />
            <Bloque className="hidden h-5 flex-1 lg:block" />
            <Bloque className="ml-auto h-5 w-16" />
            <Bloque className="hidden size-10 !rounded-full md:block" />
          </div>
        ))}
      </div>
    </Cargando>
  );
}

export function FichaSkeleton() {
  return (
    <Cargando etiqueta="Cargando cliente…">
      <Bloque className="h-4 w-20" />
      <Bloque className="mt-3 h-9 w-2/3 max-w-sm" />
      <Bloque className="mt-2 h-4 w-1/2 max-w-xs" />
      <div className="mt-6 grid gap-6 md:grid-cols-2 md:items-start">
        <div className="space-y-6">
          <Bloque className="h-52 !rounded-3xl" />
          <Bloque className="h-36 !rounded-3xl" />
          <Bloque className="h-72 !rounded-3xl" />
        </div>
        <Bloque className="h-64 !rounded-3xl" />
      </div>
    </Cargando>
  );
}

export function CalendarioSkeleton() {
  return (
    <Cargando etiqueta="Cargando calendario…">
      <div className="mt-4 flex items-center justify-between gap-3">
        <Bloque className="h-12 w-14 !rounded-full" />
        <Bloque className="h-7 w-48" />
        <Bloque className="h-12 w-14 !rounded-full" />
      </div>
      <Bloque className="mt-4 h-72 !rounded-3xl md:h-[34rem]" />
      <Bloque className="mt-6 h-6 w-48" />
      <Bloque className="mt-3 h-40 !rounded-3xl" />
    </Cargando>
  );
}

export function MarketingSkeleton() {
  return (
    <Cargando etiqueta="Cargando marketing…">
      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Bloque className="h-[34rem] !rounded-3xl" />
        <Bloque className="h-40 !rounded-3xl" />
      </div>
      <Bloque className="mt-8 h-6 w-44" />
      <Bloque className="mt-3 h-48 !rounded-3xl" />
    </Cargando>
  );
}

export function ClienteCajaSkeleton() {
  return (
    <Cargando etiqueta="Cargando cliente…">
      <div className="grid gap-4 md:grid-cols-2 md:items-start md:gap-8">
        <div className="space-y-4">
          <Bloque className="h-64 !rounded-3xl" />
          <Bloque className="h-14 !rounded-full" />
        </div>
        <Bloque className="h-64 !rounded-3xl" />
      </div>
    </Cargando>
  );
}

export function PanelSkeleton() {
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[16rem_1fr]">
      <div aria-hidden="true" className="hidden h-dvh flex-col gap-3 border-r border-beige bg-cream p-4 md:flex">
        <Bloque className="mx-auto size-24 !rounded-full" />
        <Bloque className="mt-4 h-11 !rounded-full" />
        <Bloque className="h-11 !rounded-full" />
        <Bloque className="h-11 !rounded-full" />
      </div>
      <div className="p-4 md:p-8">
        <Cargando>
          <Bloque className="h-9 w-48" />
          <Bloque className="mt-4 h-64 !rounded-3xl" />
        </Cargando>
      </div>
    </div>
  );
}

export function InicioSkeleton() {
  return (
    <Cargando etiqueta="Cargando inicio…">
      <div className="mt-4 space-y-6">
        <Bloque className="h-72 !rounded-3xl" />
        <div className="grid gap-6 md:grid-cols-2">
          <Bloque className="h-64 !rounded-3xl" />
          <Bloque className="h-64 !rounded-3xl" />
        </div>
        <Bloque className="h-72 !rounded-3xl" />
      </div>
    </Cargando>
  );
}
