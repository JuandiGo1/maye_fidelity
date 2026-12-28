import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import LinkCargando from "@/components/LinkCargando";
import { CalendarioSkeleton } from "@/components/Skeleton";
import { connection } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

const mesLargo = new Intl.DateTimeFormat("es-CO", { timeZone: "UTC", month: "long", year: "numeric" });
const hoyBogota = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }); // YYYY-MM-DD
const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

type Cumple = { id: string; nombre: string; celular: string; dia: number; edad: number };

const dosDigitos = (n: number) => String(n).padStart(2, "0");
const claveMes = (y: number, m: number) => `${y}-${dosDigitos(m)}`;
const primerNombre = (n: string) => n.trim().split(/\s+/)[0];

function mesVecino(y: number, m: number, delta: number) {
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return claveMes(d.getUTCFullYear(), d.getUTCMonth() + 1);
}

async function Mes({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  await connection(); // "hoy" depende de la hora de la solicitud
  const hoy = hoyBogota.format(new Date());
  const { m } = await searchParams;
  const valido = m && /^\d{4}-(0[1-9]|1[0-2])$/.test(m) ? m : hoy.slice(0, 7);
  const anio = Number(valido.slice(0, 4));
  const mes = Number(valido.slice(5, 7));

  const { data, error } = await supabaseAdmin().from("customers").select("id, nombre, celular, fecha_nacimiento");
  if (error) console.error("calendario:", error.message);

  const bisiesto = (anio % 4 === 0 && anio % 100 !== 0) || anio % 400 === 0;
  const diasMes = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  const porDia = new Map<number, Cumple[]>();
  for (const c of data ?? []) {
    const [ya, ma, da] = c.fecha_nacimiento.split("-").map(Number);
    if (ma !== mes) continue;
    // Quien nació un 29 de febrero celebra el 28 en años no bisiestos
    const dia = ma === 2 && da === 29 && !bisiesto ? 28 : da;
    porDia.set(dia, [...(porDia.get(dia) ?? []), { id: c.id, nombre: c.nombre, celular: c.celular, dia, edad: anio - ya }]);
  }
  const dias = [...porDia.keys()].sort((a, b) => a - b);
  const total = dias.reduce((s, d) => s + porDia.get(d)!.length, 0);

  const inicio = (new Date(Date.UTC(anio, mes - 1, 1)).getUTCDay() + 6) % 7; // semana desde el lunes
  const celdas: (number | null)[] = [...Array(inicio).fill(null), ...Array.from({ length: diasMes }, (_, i) => i + 1)];
  while (celdas.length % 7) celdas.push(null);
  const esHoy = (d: number) => `${valido}-${dosDigitos(d)}` === hoy;
  const titulo = mesLargo.format(new Date(Date.UTC(anio, mes - 1, 1)));

  return (
    <>
      <div className="mt-4 flex items-center justify-between gap-3">
        <LinkCargando href={`/calendario?m=${mesVecino(anio, mes, -1)}`} aria-label="Mes anterior" className="btn btn-tertiary !w-auto px-4">‹</LinkCargando>
        <h2 className="text-center font-display text-xl font-semibold text-balance first-letter:uppercase md:text-2xl">{titulo}</h2>
        <LinkCargando href={`/calendario?m=${mesVecino(anio, mes, 1)}`} aria-label="Mes siguiente" className="btn btn-tertiary !w-auto px-4">›</LinkCargando>
      </div>
      {valido !== hoy.slice(0, 7) && (
        <p className="mt-2 text-center"><LinkCargando href="/calendario" className="text-sm underline">Volver a este mes</LinkCargando></p>
      )}

      <div className="mt-4 overflow-hidden rounded-3xl border border-beige bg-white">
        <div aria-hidden="true" className="grid grid-cols-7 border-b border-beige bg-cream py-2 text-center text-sm font-semibold text-charcoal/70">
          {DIAS.map((d) => <span key={d}>{d}</span>)}
        </div>
        <div className="grid grid-cols-7">
          {celdas.map((d, i) => {
            if (d === null) return <div key={i} className="min-h-14 border-b border-r border-beige bg-cream/50 md:min-h-24" />;
            const lista = porDia.get(d) ?? [];
            return (
              <div
                key={i}
                className={`min-h-14 border-b border-r border-beige p-1 md:min-h-24 md:p-2 ${lista.length ? "bg-cheese/25" : ""}`}
              >
                <span aria-current={esHoy(d) ? "date" : undefined} className={`inline-grid size-6 place-items-center rounded-full text-sm tabular-nums md:size-7 ${esHoy(d) ? "bg-tomato font-bold text-white" : ""}`}>{d}</span>
                {lista.length > 0 && (
                  <>
                    <span className="mt-0.5 block text-center text-lg leading-none md:hidden"><span aria-hidden="true">🎂</span><span className="sr-only">Cumpleaños: {lista.map((c) => c.nombre).join(", ")}</span></span>
                    <ul className="mt-1 hidden space-y-0.5 text-xs md:block">
                      {lista.slice(0, 2).map((c) => (
                        <li key={c.id} className="truncate rounded-full bg-cheese px-2 py-0.5 font-semibold"><span aria-hidden="true">🎂 </span>{primerNombre(c.nombre)}</li>
                      ))}
                      {lista.length > 2 && <li className="px-2 text-charcoal/70">+{lista.length - 2} más</li>}
                    </ul>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <h2 className="mt-6 font-display text-xl font-semibold text-balance">
        {total === 0 ? "Sin cumpleaños este mes" : `${total} cumpleaños en ${titulo.split(" ")[0]}`}
      </h2>
      {total > 0 && (
        <ul className="mt-3 overflow-hidden rounded-3xl border border-beige bg-white">
          {dias.flatMap((d) => porDia.get(d)!).map((c) => (
            <li key={c.id} className="flex items-center gap-3 border-b border-beige px-4 py-3 last:border-b-0">
              <span className={`grid size-11 shrink-0 place-items-center rounded-full font-display text-lg font-semibold tabular-nums ${esHoy(c.dia) ? "bg-tomato text-white" : "bg-cheese"}`}>{c.dia}</span>
              <div className="min-w-0 flex-1">
                <Link href={`/clientes/${c.id}`} className="block truncate font-display text-lg font-semibold hover:underline">{c.nombre}</Link>
                <p className="text-sm text-charcoal/70">
                  {c.edad > 0 ? `Cumple ${c.edad} ${c.edad === 1 ? "año" : "años"}` : "Cumpleaños"} · <span className="tabular-nums">{c.celular}</span>
                  {esHoy(c.dia) && <strong className="text-tomato"> · ¡Hoy!</strong>}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export const metadata: Metadata = { title: "Calendario" };

export default function Calendario({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  return (
    <div className="mx-auto max-w-5xl p-4 md:p-8">
      <h1 className="text-2xl font-bold md:text-3xl">Calendario</h1>
      <p className="mt-1 text-charcoal/70">Cumpleaños de los clientes.</p>
      <Suspense fallback={<CalendarioSkeleton />}>
        <Mes searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
