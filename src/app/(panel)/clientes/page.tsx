import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import LinkCargando from "@/components/LinkCargando";
import { ListaClientesSkeleton } from "@/components/Skeleton";
import FiltrosClientes from "./FiltrosClientes";
import { supabaseAdmin } from "@/lib/supabase/admin";
import CopiarLink from "./CopiarLink";

const POR_PAGINA = 20;
const ORDENES = ["nombre_asc", "nombre_desc", "sellos_desc", "sellos_asc"] as const;
type Orden = (typeof ORDENES)[number];
const cumple = new Intl.DateTimeFormat("es-CO", { timeZone: "UTC", day: "numeric", month: "long" });

type Fila = {
  id: string; nombre: string; celular: string; email: string | null; fecha_nacimiento: string;
  cards: { sellos: number } | { sellos: number }[] | null;
};
const sellosDe = (c: Fila["cards"]) => (Array.isArray(c) ? c[0]?.sellos : c?.sellos) ?? 0;

async function Lista({ searchParams }: { searchParams: Promise<{ q?: string; p?: string; o?: string }> }) {
  const { q = "", p = "1", o = "nombre_asc" } = await searchParams;
  const orden: Orden = (ORDENES as readonly string[]).includes(o) ? (o as Orden) : "nombre_asc";
  const pagina = Math.max(1, parseInt(p, 10) || 1);
  // Quita los caracteres que rompen el filtro de PostgREST
  const termino = q.replace(/[,()%*\\"']/g, " ").trim().slice(0, 60);

  const sb = supabaseAdmin();
  const buscar = `nombre.ilike.%${termino}%,celular.ilike.%${termino}%,email.ilike.%${termino}%`;
  const enlace = (n: number) => `/clientes?${new URLSearchParams({ ...(termino ? { q: termino } : {}), ...(orden !== "nombre_asc" ? { o: orden } : {}), p: String(n) })}`;

  // Primero se cuenta, para no pedir una página que no existe
  let conteo = sb.from("customers").select("id", { count: "exact", head: true });
  if (termino) conteo = conteo.or(buscar);
  const { count } = await conteo;
  const total = count ?? 0;
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  if (pagina > paginas) redirect(enlace(paginas)); // página fuera de rango: va a la última

  let consulta = sb
    .from("customers")
    .select("id, nombre, celular, email, fecha_nacimiento, cards(sellos)")
    .range((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA - 1);
  // Por sellos: se ordena por el contador de la tarjeta y, a igualdad, por nombre
  consulta = orden.startsWith("sellos")
    ? consulta.order("cards(sellos)", { ascending: orden === "sellos_asc" }).order("nombre", { ascending: true })
    : consulta.order("nombre", { ascending: orden === "nombre_asc" });
  if (termino) consulta = consulta.or(buscar);
  const { data, error } = await consulta;
  if (error) console.error("clientes:", error.message);

  const filas = (data ?? []) as unknown as Fila[];
  const desde = (pagina - 1) * POR_PAGINA + 1;

  return (
    <>
      <p className="mt-3 text-sm text-charcoal/70" aria-live="polite">
        {total === 0 ? (termino ? `Sin resultados para “${termino}”.` : "Aún no hay clientes registrados.") : `${total} ${total === 1 ? "cliente" : "clientes"}${termino ? ` para “${termino}”` : ""}${paginas > 1 ? ` · mostrando ${desde}–${desde + filas.length - 1}` : ""}`}
      </p>

      {filas.length > 0 && (
        <ul role="table" aria-label="Clientes" className="mt-3 overflow-hidden rounded-3xl border border-beige bg-white">
          <li role="row" className="hidden md:grid-cols-[minmax(0,1fr)_4.5rem_7rem_6rem] lg:grid-cols-[minmax(0,1.6fr)_7.5rem_minmax(0,2fr)_4.5rem_7.5rem_6rem] gap-3 border-b border-beige bg-cream px-4 py-2 text-sm font-semibold text-charcoal/70 md:grid">
            <span role="columnheader">Nombre</span><span role="columnheader" className="hidden lg:block">Celular</span><span role="columnheader" className="hidden lg:block">Correo</span><span role="columnheader">Sellos</span><span role="columnheader">Cumpleaños</span><span role="columnheader" className="sr-only">Acciones</span>
          </li>
          {filas.map((c) => (
            <li key={c.id} role="row" className="grid gap-x-3 gap-y-1 border-b border-beige px-4 py-3 last:border-b-0 md:grid-cols-[minmax(0,1fr)_4.5rem_7rem_6rem] lg:grid-cols-[minmax(0,1.6fr)_7.5rem_minmax(0,2fr)_4.5rem_7.5rem_6rem] md:items-center">
              <div role="cell" className="min-w-0"><Link href={`/clientes/${c.id}`} className="block truncate font-display text-lg font-semibold hover:underline">{c.nombre}</Link><span className="hidden text-sm tabular-nums text-charcoal/70 md:block lg:hidden">{c.celular}</span></div>
              <span role="cell" className="tabular-nums md:hidden lg:block"><span className="text-charcoal/60 lg:hidden">Celular: </span>{c.celular}</span>
              <span role="cell" className="min-w-0 truncate md:hidden lg:block"><span className="text-charcoal/60 lg:hidden">Correo: </span>{c.email ?? <span className="text-charcoal/50">—</span>}</span>
              <span role="cell" className="tabular-nums"><span className="text-charcoal/60 md:hidden">Sellos: </span>{sellosDe(c.cards)} de 10</span>
              <span role="cell"><span className="text-charcoal/60 md:hidden">Cumpleaños: </span>{cumple.format(new Date(`${c.fecha_nacimiento}T00:00:00Z`))}</span>
              <span role="cell" className="mt-1 flex gap-2 md:mt-0 md:justify-end">
                <Link href={`/clientes/${c.id}`} aria-label={`Editar a ${c.nombre}`} className="group relative rounded-full border-2 border-charcoal bg-white px-3 py-1 text-sm font-display font-semibold hover:brightness-95 md:grid md:size-10 md:place-items-center md:p-0">
                  <span className="md:hidden">Editar</span>
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="hidden size-5 md:block" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
                  <span role="tooltip" className="pointer-events-none absolute -top-9 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-charcoal px-2 py-1 text-xs text-white md:group-hover:block md:group-focus-visible:block">Editar</span>
                </Link>
                <CopiarLink id={c.id} nombre={c.nombre} celular={c.celular} compacto />
              </span>
            </li>
          ))}
        </ul>
      )}

      {paginas > 1 && (
        <nav aria-label="Páginas" className="mt-4 flex items-center justify-between gap-3">
          {pagina > 1 ? <LinkCargando href={enlace(pagina - 1)} className="btn btn-tertiary !w-auto px-5">Anterior</LinkCargando> : <span />}
          <span className="text-sm tabular-nums text-charcoal/70">Página {pagina} de {paginas}</span>
          {pagina < paginas ? <LinkCargando href={enlace(pagina + 1)} className="btn btn-tertiary !w-auto px-5">Siguiente</LinkCargando> : <span />}
        </nav>
      )}
    </>
  );
}

export const metadata: Metadata = { title: "Clientes" };

export default function Clientes({ searchParams }: { searchParams: Promise<{ q?: string; p?: string; o?: string }> }) {
  return (
    <div className="mx-auto max-w-5xl p-4 md:p-8">
      <h1 className="text-2xl font-bold md:text-3xl">Clientes</h1>
      <Suspense fallback={<div className="mt-4 h-12 skeleton" aria-hidden="true" />}>
        <FiltrosClientes />
      </Suspense>
      <Suspense fallback={<ListaClientesSkeleton />}>
        <Lista searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
