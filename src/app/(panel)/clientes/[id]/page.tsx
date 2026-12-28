import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";
import { getStaff } from "@/lib/staff";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { FichaSkeleton } from "@/components/Skeleton";
import LinkCargando from "@/components/LinkCargando";
import { codigoTarjeta, historialCliente } from "@/lib/clientes";
import CardStamps from "@/components/CardStamps";
import Historial from "@/components/Historial";
import CopiarLink from "../CopiarLink";
import EditarCliente from "../EditarCliente";
import AccionesAdmin from "../AccionesAdmin";

const fecha = new Intl.DateTimeFormat("es-CO", { timeZone: "America/Bogota", day: "numeric", month: "long", year: "numeric" });

async function Ficha({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const [staff, { data: c }, historial] = await Promise.all([
    getStaff(),
    supabaseAdmin().from("customers")
      .select("id, nombre, celular, email, fecha_nacimiento, acepta_marketing, created_at, cards(sellos, ciclo)")
      .eq("id", id).maybeSingle(),
    historialCliente(id, 50),
  ]);
  if (!c) notFound();
  const card = (Array.isArray(c.cards) ? c.cards[0] : c.cards) as { sellos: number; ciclo: number } | null;
  const sellos = card?.sellos ?? 0;

  return (
    <div className="mx-auto max-w-5xl p-4 md:p-8">
      <LinkCargando href="/clientes" className="text-sm font-semibold underline">← Clientes</LinkCargando>
      <h1 className="mt-2 text-2xl font-bold md:text-3xl">{c.nombre}</h1>
      <p className="text-charcoal/70">
        <span translate="no" className="tabular-nums">{codigoTarjeta(c.id)}</span> · Registrado el {fecha.format(new Date(c.created_at))}
      </p>

      <div className="mt-6 grid gap-6 md:grid-cols-2 md:items-start">
        <div className="space-y-6">
          <section aria-label="Tarjeta" className="rounded-3xl border border-beige bg-cream p-4">
            <p className="mb-3 font-display text-lg font-semibold tabular-nums">{sellos} de 10 sellos</p>
            <CardStamps sellos={sellos} />
          </section>
          <CopiarLink id={c.id} nombre={c.nombre} celular={c.celular} />
          <EditarCliente cliente={{ id: c.id, nombre: c.nombre, celular: c.celular, email: c.email, fecha_nacimiento: c.fecha_nacimiento, acepta_marketing: c.acepta_marketing }} />
          {staff?.rol === "admin" && <AccionesAdmin id={c.id} nombre={c.nombre} sellos={sellos} />}
        </div>
        <Historial eventos={historial} />
      </div>
    </div>
  );
}

export const metadata: Metadata = { title: "Ficha del cliente" };

export default function Cliente(props: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-5xl p-4 md:p-8"><FichaSkeleton /></div>}>
      <Ficha {...props} />
    </Suspense>
  );
}
