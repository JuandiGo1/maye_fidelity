import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getStaff } from "@/lib/staff";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { destinatarios, suscripcionesDe } from "@/lib/marketing";
import { pushConfigurado } from "@/lib/push";
import { walletConfigurado } from "@/lib/wallet";
import { MarketingSkeleton } from "@/components/Skeleton";
import Historial from "./HistorialCampanas";
import EnviarMensaje from "./EnviarMensaje";

async function Contenido() {
  await connection();
  const staff = await getStaff();
  if (staff?.rol !== "admin") redirect("/caja"); // Marketing es solo para el administrador

  const [todos, cumple, { data: campanas }] = await Promise.all([
    destinatarios("todos"),
    destinatarios("cumpleanos_hoy"),
    supabaseAdmin()
      .from("campaigns")
      .select("id, created_at, titulo, mensaje, audiencia, notificar, vence_at, canal_wallet, canal_web, web_enviados, web_fallidos, destinatarios, enviados, sin_tarjeta, fallidos, staff_users(nombre)")
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  const [subsTodos, subsCumple] = await Promise.all([suscripcionesDe(todos.map((c) => c.id)), suscripcionesDe(cumple.map((c) => c.id))]);
  const clientesConAvisos = (subs: { customer_id: string }[]) => new Set(subs.map((s) => s.customer_id)).size;

  return (
    <>
      {!walletConfigurado() && (
        <p role="alert" className="mt-4 rounded-2xl bg-tomato/10 p-3 text-sm font-semibold text-tomato">Google Wallet no está configurado: no se pueden enviar mensajes.</p>
      )}
      <EnviarMensaje
        conteos={{ todos: todos.length, cumpleanos_hoy: cumple.length }}
        web={{ disponible: pushConfigurado(), todos: clientesConAvisos(subsTodos), cumpleanos_hoy: clientesConAvisos(subsCumple) }}
      />
      <h2 className="mt-8 font-display text-xl font-semibold">Mensajes enviados</h2>
      <Historial campanas={(campanas ?? []) as never} ahora={new Date().getTime()} />
    </>
  );
}

export const metadata: Metadata = { title: "Marketing" };

export default function Marketing() {
  return (
    <div className="mx-auto max-w-5xl p-4 md:p-8">
      <h1 className="text-2xl font-bold md:text-3xl">Marketing</h1>
      <p className="mt-1 text-charcoal/70">Envía ofertas a la tarjeta de Wallet o como aviso en el celular de los clientes que aceptaron recibirlas.</p>
      <Suspense fallback={<MarketingSkeleton />}>
        <Contenido />
      </Suspense>
    </div>
  );
}
