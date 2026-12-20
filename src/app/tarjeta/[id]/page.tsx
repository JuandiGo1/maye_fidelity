import { Suspense } from "react";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/admin";
import CardStamps from "@/components/CardStamps";
import { Art, ClubHeader } from "@/components/Brand";
import { walletConfigurado } from "@/lib/wallet";

async function Contenido({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ wallet?: string }> }) {
  const { id } = await params;
  const { wallet } = await searchParams;
  if (!z.uuid().safeParse(id).success) notFound();

  const sb = supabaseAdmin();
  const [{ data: card }, { data: tiers }] = await Promise.all([
    sb.from("cards").select("sellos, customers(nombre)").eq("customer_id", id).maybeSingle(),
    sb.from("reward_tiers").select("sellos_requeridos, reward_options(producto, activo)")
      .eq("activo", true).order("sellos_requeridos"),
  ]);
  if (!card) notFound();

  const nombre = (card.customers as unknown as { nombre: string }).nombre;
  const primerNombre = nombre.split(" ")[0];
  const qr = await QRCode.toDataURL(id, { margin: 1, width: 360, color: { dark: "#171313", light: "#ffffff" } });
  const codigo = `MAYE-${id.slice(0, 8).toUpperCase()}`;
  const faltan = 10 - card.sellos;

  const lista = new Intl.ListFormat("es", { style: "long", type: "conjunction" });
  const productos = (n: number) =>
    (tiers?.find((t) => t.sellos_requeridos === n)?.reward_options as { producto: string; activo: boolean }[] | undefined)
      ?.filter((o) => o.activo).map((o) => o.producto) ?? [];
  const primera = productos(5);
  const final = productos(10);

  return (
    <main id="contenido" className="mx-auto max-w-md sm:p-4 md:max-w-3xl">
      <article className="overflow-hidden bg-cream shadow-[0_10px_30px_rgba(23,19,19,0.08)] sm:rounded-[2rem] sm:border sm:border-beige">
        <ClubHeader>
          <h1 className="text-[1.75rem] font-bold leading-tight">¡Hola, {primerNombre}!</h1>
          <p className="mt-0.5 text-charcoal/75">Gracias por preferirnos.</p>
        </ClubHeader>

        <div className="grid gap-6 px-5 pb-6 pt-7 md:grid-cols-2 md:items-start md:gap-x-10 md:px-10 md:pb-10 md:pt-9">
          <section aria-labelledby="progreso">
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 id="progreso" className="text-xl font-semibold tabular-nums">{card.sellos} de 10 sellos</h2>
              <p className="text-sm text-charcoal/70">
                {faltan === 0 ? "¡Reclama tu premio en caja!" : faltan === 1 ? "Falta 1" : `Faltan ${faltan}`}
              </p>
            </div>
            <CardStamps sellos={card.sellos} />
          </section>

          <div className="space-y-6">
          <section aria-label="Recompensas" className="divide-y divide-beige rounded-3xl border border-beige bg-white">
            <div className="flex items-center gap-3 p-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-cheese">
                <Art name="regalo" className="h-7 w-auto" />
              </div>
              <div className="leading-snug">
                <p className="font-display font-semibold">Primera recompensa · 5 sellos</p>
                <p className="text-sm text-charcoal/75">{lista.format(primera) || "Sorpresa de la casa"}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-cheese">
                <Art name="corona" className="h-7 w-auto" />
              </div>
              <div className="leading-snug">
                <p className="font-display font-semibold">Recompensa final · 10 sellos</p>
                <p className="text-sm text-charcoal/75">A tu elección: {lista.format(final) || "producto gratis"}</p>
              </div>
            </div>
          </section>

          {walletConfigurado() && (
            <section aria-label="Guardar en el celular" className="space-y-2">
              <a href={`/tarjeta/${id}/wallet`} rel="nofollow" className="btn bg-charcoal text-white">Agregar a Google Wallet</a>
              {wallet === "error" ? (
                <p role="alert" className="text-sm font-semibold text-tomato">No pudimos abrir Google Wallet. Intenta de nuevo en un momento.</p>
              ) : (
                <p className="text-center text-sm text-charcoal/70">Tu tarjeta quedará en el celular y los sellos se actualizan solos.</p>
              )}
            </section>
          )}

          <section className="flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt="Código QR de tu tarjeta" width={112} height={112} className="h-28 w-28 shrink-0 rounded-2xl border border-beige bg-white p-1.5" />
            <div className="min-w-0">
              <p title={nombre} className="truncate font-display text-2xl font-semibold">{nombre}</p>
              <p className="text-sm text-charcoal/70">Tarjeta <span translate="no" className="tabular-nums">{codigo}</span></p>
              <p className="mt-2 text-sm text-charcoal/70">Muestra este código en caja para sumar tu sello.</p>
            </div>
          </section>
          </div>
        </div>
      </article>
    </main>
  );
}

export default function Tarjeta(props: { params: Promise<{ id: string }>; searchParams: Promise<{ wallet?: string }> }) {
  return (
    <Suspense fallback={<p className="p-6 text-center font-display text-lg">Cargando tu tarjeta…</p>}>
      <Contenido {...props} />
    </Suspense>
  );
}
