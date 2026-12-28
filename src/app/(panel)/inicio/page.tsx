import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { after, connection } from "next/server";
import { Art } from "@/components/Brand";
import Donut from "@/components/Donut";
import { InicioSkeleton } from "@/components/Skeleton";
import { datosDashboard } from "@/lib/dashboard";
import { sincronizarWallet, walletConfigurado } from "@/lib/wallet";
import ActualizarWallet from "./ActualizarWallet";

export const metadata: Metadata = { title: "Inicio" };

const diaMes = new Intl.DateTimeFormat("es-CO", { timeZone: "UTC", day: "numeric", month: "long" });
const fechaHora = new Intl.DateTimeFormat("es-CO", { timeZone: "America/Bogota", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const mesLargo = new Intl.DateTimeFormat("es-CO", { timeZone: "America/Bogota", month: "long" });

const cuando = (dias: number) => (dias === 0 ? "¡Hoy!" : dias === 1 ? "Mañana" : `En ${dias} días`);
const MEDALLAS = ["bg-cheese", "bg-beige", "bg-orange/40", "bg-cream", "bg-cream"];

async function Panelinicio() {
  await connection();
  const d = await datosDashboard();

  // Los datos de Wallet se refrescan solos si tienen más de media hora
  const vencida = !d.walletVerificadaAt || new Date().getTime() - new Date(d.walletVerificadaAt).getTime() > 30 * 60 * 1000;
  if (vencida && walletConfigurado()) after(() => sincronizarWallet().catch(() => {}));

  const mes = mesLargo.format(new Date());

  return (
    <div className="mt-4 space-y-6">
      <section aria-labelledby="alcance" className="rounded-3xl border border-beige bg-white p-4 md:p-6">
        <h2 id="alcance" className="font-display text-xl font-semibold">Tus clientes</h2>
        <p className="mt-1 text-sm text-charcoal/70"><strong className="tabular-nums text-charcoal">{d.registrados}</strong> {d.registrados === 1 ? "cliente registrado" : "clientes registrados"}</p>
        <div className="mt-4 grid grid-cols-2 gap-6 md:grid-cols-3">
          <div className="col-span-2 flex justify-center md:col-span-1">
            <Donut valor={d.registrados} total={d.registrados} etiqueta="Registrados" color="var(--tomato)" />
          </div>
          <Donut valor={d.conWallet} total={d.registrados} etiqueta="Con tarjeta en Wallet" color="var(--orange)" />
          <Donut valor={d.conAvisos} total={d.registrados} etiqueta="Con avisos activados" color="var(--charcoal)" />
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-beige pt-4">
          <p className="text-xs text-charcoal/60">
            Wallet verificado: {d.walletVerificadaAt ? <time dateTime={d.walletVerificadaAt}>{fechaHora.format(new Date(d.walletVerificadaAt))}</time> : "aún no"}. Los avisos cuentan clientes con al menos un celular suscrito.
          </p>
          {walletConfigurado() && <ActualizarWallet />}
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2 md:items-start">
        <section aria-labelledby="del-mes" className="rounded-3xl border-2 border-cheese bg-white p-4 md:p-6">
          <h2 id="del-mes" className="flex items-center gap-2 font-display text-xl font-semibold">
            <Art name="corona" className="h-7 w-auto" /> Cliente del mes
          </h2>
          {d.clienteDelMes ? (
            <div className="mt-3">
              <Link href={`/clientes/${d.clienteDelMes.id}`} className="block break-words font-display text-2xl font-bold hover:underline">{d.clienteDelMes.nombre}</Link>
              <p className="tabular-nums text-sm text-charcoal/70">{d.clienteDelMes.celular}</p>
              <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-2xl bg-cheese/40 p-2"><dt className="text-xs font-semibold">En {mes}</dt><dd className="font-display text-2xl font-bold tabular-nums">{d.clienteDelMes.sellosMes}</dd></div>
                <div className="rounded-2xl bg-cream p-2"><dt className="text-xs font-semibold">Tarjeta ahora</dt><dd className="font-display text-2xl font-bold tabular-nums">{d.clienteDelMes.sellosActuales}<span className="text-sm">/10</span></dd></div>
                <div className="rounded-2xl bg-cream p-2"><dt className="text-xs font-semibold">Total histórico</dt><dd className="font-display text-2xl font-bold tabular-nums">{d.clienteDelMes.sellosTotal}</dd></div>
              </dl>
              <p className="mt-3 text-xs text-charcoal/60">Cliente desde el <time dateTime={d.clienteDelMes.desde}>{new Intl.DateTimeFormat("es-CO", { timeZone: "America/Bogota", day: "numeric", month: "long", year: "numeric" }).format(new Date(d.clienteDelMes.desde))}</time>.</p>
            </div>
          ) : (
            <p className="mt-3 text-charcoal/70">Aún no hay sellos este mes.</p>
          )}
        </section>

        <section aria-labelledby="cumples" className="rounded-3xl border border-beige bg-white p-4 md:p-6">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="cumples" className="font-display text-xl font-semibold">Próximos cumpleaños</h2>
            <Link href="/calendario" className="text-sm font-semibold underline">Ver calendario</Link>
          </div>
          {d.cumples.length === 0 ? (
            <p className="mt-3 text-charcoal/70">Todavía no hay cumpleaños registrados.</p>
          ) : (
            <ul className="mt-3 divide-y divide-beige">
              {d.cumples.map((c) => (
                <li key={c.id} className="flex items-center gap-3 py-2.5">
                  <span className={`grid size-11 shrink-0 place-items-center rounded-full font-display text-lg font-semibold tabular-nums ${c.dias === 0 ? "bg-tomato text-white" : "bg-cheese"}`}>{c.dia}</span>
                  <div className="min-w-0 flex-1">
                    <Link href={`/clientes/${c.id}`} className="block truncate font-display text-lg font-semibold hover:underline">{c.nombre}</Link>
                    <p className="text-sm text-charcoal/70">{diaMes.format(new Date(Date.UTC(2000, c.mes - 1, c.dia)))} · cumple {c.edad}</p>
                  </div>
                  <span className={`shrink-0 text-sm font-semibold ${c.dias === 0 ? "text-tomato" : "text-charcoal/70"}`}>{cuando(c.dias)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section aria-labelledby="top" className="rounded-3xl border border-beige bg-white p-4 md:p-6">
        <h2 id="top" className="font-display text-xl font-semibold">Top 5 histórico</h2>
        <p className="mt-1 text-sm text-charcoal/70">Los clientes que más sellos han recibido desde que empezó el Club.</p>
        {d.top.length === 0 ? (
          <p className="mt-3 text-charcoal/70">Aún no hay sellos registrados.</p>
        ) : (
          <ol className="mt-3 divide-y divide-beige">
            {d.top.map((c, i) => (
              <li key={c.customer_id} className="flex items-center gap-3 py-2.5">
                <span className={`grid size-9 shrink-0 place-items-center rounded-full border-2 border-charcoal font-display font-bold tabular-nums ${MEDALLAS[i]}`}><span className="sr-only">Puesto </span>{i + 1}</span>
                <Link href={`/clientes/${c.customer_id}`} className="min-w-0 flex-1 truncate font-display text-lg font-semibold hover:underline">{c.nombre}</Link>
                <span className="shrink-0 font-display text-lg font-bold tabular-nums">{c.total} <span className="text-sm font-semibold text-charcoal/70">{c.total === 1 ? "sello" : "sellos"}</span></span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

export default function Inicio() {
  return (
    <div className="mx-auto max-w-5xl p-4 md:p-8">
      <h1 className="text-2xl font-bold md:text-3xl">Inicio</h1>
      <p className="mt-1 text-charcoal/70">Cómo va el Club Maye.</p>
      <Suspense fallback={<InicioSkeleton />}>
        <Panelinicio />
      </Suspense>
    </div>
  );
}
