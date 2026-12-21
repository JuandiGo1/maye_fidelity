"use server";

import { after } from "next/server";
import { z } from "zod";
import { getStaff } from "@/lib/staff";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { sincronizarTarjeta } from "@/lib/wallet";

export type Premio = { tier_id: number; sellos: number; nombre: string; opciones: { id: number; producto: string }[] };
export type Evento = { id: string; fecha: string; texto: string; por: string };
export type Resumen =
  | { ok: false; error: string }
  | { ok: true; customerId: string; nombre: string; codigo: string; sellos: number; premios: Premio[]; historial: Evento[] };

function textoEvento(accion: string, d: Record<string, unknown>): string {
  switch (accion) {
    case "registro": return "Se registró en el Club";
    case "sello": return typeof d.sellos === "number" ? `Sello ${d.sellos} de 10` : "Sello sumado";
    case "canje": return `Canjeó ${d.producto ?? "un premio"}${d.hito ? ` (${d.hito} sellos)` : ""}`;
    case "edicion": return typeof d.resumen === "string" ? `Editó: ${d.resumen}` : "Editó los datos del cliente";
    default: return accion;
  }
}

const uuid = z.uuid();

async function resumen(customerId: string): Promise<Resumen> {
  const sb = supabaseAdmin();
  const { data: card } = await sb
    .from("cards")
    .select("id, ciclo, sellos, customers(nombre)")
    .eq("customer_id", customerId)
    .maybeSingle();
  if (!card) return { ok: false, error: "Cliente no encontrado" };

  const [{ data: tiers }, { data: done }, { data: eventos }] = await Promise.all([
    sb.from("reward_tiers").select("id, sellos_requeridos, nombre, reward_options(id, producto, activo)")
      .eq("activo", true).lte("sellos_requeridos", card.sellos).order("sellos_requeridos"),
    sb.from("redemptions").select("tier_id").eq("card_id", card.id).eq("ciclo", card.ciclo),
    sb.from("audit_log").select("id, created_at, accion, detalle, staff_users(nombre)")
      .eq("customer_id", customerId).order("created_at", { ascending: false }).limit(25),
  ]);
  const hechos = new Set((done ?? []).map((r) => r.tier_id));

  const premios: Premio[] = (tiers ?? [])
    .filter((t) => !hechos.has(t.id))
    .map((t) => ({
      tier_id: t.id,
      sellos: t.sellos_requeridos,
      nombre: t.nombre,
      opciones: (t.reward_options as { id: number; producto: string; activo: boolean }[])
        .filter((o) => o.activo).map((o) => ({ id: o.id, producto: o.producto })),
    }));

  return {
    ok: true,
    customerId,
    nombre: (card.customers as unknown as { nombre: string }).nombre,
    codigo: `MAYE-${customerId.slice(0, 8).toUpperCase()}`,
    sellos: card.sellos,
    premios,
    historial: (eventos ?? []).map((e) => ({
      id: e.id,
      fecha: e.created_at,
      texto: textoEvento(e.accion, (e.detalle ?? {}) as Record<string, unknown>),
      por: (e.staff_users as unknown as { nombre: string } | null)?.nombre ?? (e.accion === "registro" ? "El cliente" : "Sistema"),
    })),
  };
}

export async function buscarCliente(raw: string): Promise<Resumen> {
  if (!(await getStaff())) return { ok: false, error: "Sesión expirada" };
  const id = raw.trim();
  if (!uuid.safeParse(id).success) return { ok: false, error: "Código QR no válido" };
  return resumen(id);
}

const MENSAJES: Record<string, string> = {
  ya_sello_hoy: "Este cliente ya sumó su sello hoy",
  ciclo_completo: "Tarjeta completa: debe canjear su premio de 10 sellos",
  cliente_no_existe: "Cliente no encontrado",
};

export async function sumarSello(customerId: string): Promise<Resumen & { aviso?: string }> {
  const staff = await getStaff();
  if (!staff) return { ok: false, error: "Sesión expirada" };
  if (!uuid.safeParse(customerId).success) return { ok: false, error: "Código QR no válido" };

  const { data, error } = await supabaseAdmin().rpc("add_stamp", { p_customer_id: customerId, p_staff_id: staff.id });
  if (error) { console.error("add_stamp:", error.message); return { ok: false, error: "Error al sumar el sello" }; }
  const r = await resumen(customerId);
  if (!data.ok) return r.ok ? { ...r, aviso: MENSAJES[data.error] ?? "No se pudo sumar" } : r;
  after(() => sincronizarTarjeta(customerId)); // actualiza la tarjeta de Google Wallet sin demorar al cajero
  return r.ok ? { ...r, aviso: `Sello sumado (${data.sellos}/10)` } : r;
}

export async function canjear(customerId: string, optionId: number): Promise<Resumen & { aviso?: string }> {
  const staff = await getStaff();
  if (!staff) return { ok: false, error: "Sesión expirada" };
  if (!uuid.safeParse(customerId).success) return { ok: false, error: "Código QR no válido" };

  const { data, error } = await supabaseAdmin().rpc("redeem_reward", {
    p_customer_id: customerId, p_option_id: optionId, p_staff_id: staff.id,
  });
  if (error) { console.error("redeem_reward:", error.message); return { ok: false, error: "Error al canjear" }; }
  const r = await resumen(customerId);
  if (!data.ok) return r.ok ? { ...r, aviso: `No se pudo canjear (${data.error})` } : r;
  after(() => sincronizarTarjeta(customerId));
  return r.ok ? { ...r, aviso: data.reinicio ? "Premio canjeado. Tarjeta reiniciada" : "Premio canjeado" } : r;
}
