import { Suspense } from "react";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/admin";

async function Contenido({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const { data: card } = await supabaseAdmin()
    .from("cards")
    .select("sellos, customers(nombre)")
    .eq("customer_id", id)
    .maybeSingle();
  if (!card) notFound();

  const nombre = (card.customers as unknown as { nombre: string }).nombre;
  const qr = await QRCode.toDataURL(id, { margin: 1, width: 320 });

  return (
    <main className="mx-auto max-w-md p-6 text-center">
      <h1 className="text-2xl font-bold">¡Hola, {nombre.split(" ")[0]}!</h1>
      <p className="mt-1 text-neutral-600">Llevas {card.sellos} de 10 sellos</p>
      <div className="my-6 grid grid-cols-5 gap-2">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className={`aspect-square rounded-full border-2 ${i < card.sellos ? "border-red-600 bg-red-600" : "border-neutral-300"}`} />
        ))}
      </div>
      {/* Fase 3: aquí va el botón "Agregar a Google Wallet" */}
      <p className="text-sm text-neutral-600">Muestra este código en caja para sumar tu sello:</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={qr} alt="Código QR de tu tarjeta" className="mx-auto mt-2 h-64 w-64" />
      <p className="mt-4 text-xs text-neutral-500">Guarda esta página en tus favoritos.</p>
    </main>
  );
}

export default function Tarjeta(props: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="p-6 text-center">Cargando tu tarjeta…</p>}>
      <Contenido {...props} />
    </Suspense>
  );
}
