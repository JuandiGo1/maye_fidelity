"use client";

import CardStamps from "@/components/CardStamps";
import { Art } from "@/components/Brand";
import type { Resumen } from "./actions";

type Cliente = Extract<Resumen, { ok: true }>;

const fechaHora = new Intl.DateTimeFormat("es-CO", {
  timeZone: "America/Bogota", day: "numeric", month: "short", hour: "numeric", minute: "2-digit",
});

export default function ClienteResultado({ cliente, aviso, ocupado, onSumar, onCanjear }: {
  cliente: Cliente;
  aviso?: string;
  ocupado: boolean;
  onSumar: () => void;
  onCanjear: (optionId: number, producto: string) => void;
}) {
  const completa = cliente.sellos >= 10;
  return (
    <div className="grid gap-5 md:grid-cols-2 md:items-start">
      <div className="space-y-4">
        {aviso && <p role="status" className="rounded-2xl bg-cheese p-3 font-semibold">{aviso}</p>}

        {/* La tarjeta del cliente, tal como la ve él */}
        <article className="overflow-hidden rounded-3xl border border-beige bg-cream shadow-[0_6px_20px_rgba(23,19,19,0.07)]">
          <header className="flex items-center gap-3 bg-tomato px-4 py-3 text-white">
            <div className="min-w-0 flex-1">
              <h2 className="truncate font-display text-xl font-semibold">{cliente.nombre}</h2>
              <p className="text-sm text-white/85"><span translate="no" className="tabular-nums">{cliente.codigo}</span></p>
            </div>
            <p className="shrink-0 rounded-full border-2 border-charcoal bg-cheese px-3 py-0.5 font-display text-sm font-semibold tabular-nums text-charcoal">
              {cliente.sellos} de 10
            </p>
          </header>
          <div className="p-4"><CardStamps sellos={cliente.sellos} /></div>
        </article>

        <button disabled={ocupado || completa} onClick={onSumar} className="btn btn-primary !py-4">
          {ocupado ? "Procesando…" : completa ? "Tarjeta completa: canjea el premio" : "Sumar sello"}
        </button>

        {cliente.premios.map((p) => (
          <section key={p.tier_id} className="rounded-3xl border-2 border-cheese bg-white p-3">
            <p className="flex items-center gap-2 font-display font-semibold">
              <Art name={p.sellos >= 10 ? "corona" : "regalo"} className="h-6 w-auto" />
              Premio disponible · {p.sellos} sellos
            </p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {p.opciones.map((o) => (
                <button key={o.id} disabled={ocupado} onClick={() => onCanjear(o.id, o.producto)} className="btn btn-secondary !py-2.5 sm:only:col-span-2">
                  {o.producto}
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>

      <section aria-labelledby="historial" className="rounded-3xl border border-beige bg-white p-4">
        <h3 id="historial" className="font-display text-lg font-semibold">Historial</h3>
        {cliente.historial.length === 0 ? (
          <p className="mt-2 text-sm text-charcoal/70">Aún no hay movimientos.</p>
        ) : (
          <ol className="mt-3 divide-y divide-beige">
            {cliente.historial.map((e) => (
              <li key={e.id} className="py-2.5">
                <p className="font-semibold leading-snug">{e.texto}</p>
                <p className="text-sm text-charcoal/70">
                  {e.por} · <time dateTime={e.fecha} className="tabular-nums">{fechaHora.format(new Date(e.fecha))}</time>
                </p>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
