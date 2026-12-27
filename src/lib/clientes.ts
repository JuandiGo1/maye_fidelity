import { supabaseAdmin } from "./supabase/admin";

export type Evento = { id: string; fecha: string; texto: string; por: string };

function textoEvento(accion: string, d: Record<string, unknown>): string {
  switch (accion) {
    case "registro": return "Se registró en el Club";
    case "sello": return typeof d.sellos === "number" ? `Sello ${d.sellos} de 10` : "Sello sumado";
    case "canje": return `Canjeó ${d.producto ?? "un premio"}${d.hito ? ` (${d.hito} sellos)` : ""}`;
    case "quitar_sello": {
      const n = Number(d.cantidad) || 1;
      return `Quitó ${n} ${n === 1 ? "sello" : "sellos"} (quedan ${d.sellos ?? "?"} de 10)${typeof d.motivo === "string" ? `: ${d.motivo}` : ""}`;
    }
    case "edicion": return typeof d.resumen === "string" ? `Editó: ${d.resumen}` : "Editó los datos del cliente";
    default: return accion;
  }
}

/** Historial de un cliente: qué pasó, quién lo hizo y cuándo (más reciente primero). */
export async function historialCliente(customerId: string, limite = 25): Promise<Evento[]> {
  const { data } = await supabaseAdmin()
    .from("audit_log")
    .select("id, created_at, accion, detalle, staff_users(nombre)")
    .eq("customer_id", customerId)
    .order("created_at", { ascending: false })
    .limit(limite);
  return (data ?? []).map((e) => ({
    id: e.id,
    fecha: e.created_at,
    texto: textoEvento(e.accion, (e.detalle ?? {}) as Record<string, unknown>),
    por: (e.staff_users as unknown as { nombre: string } | null)?.nombre ?? (e.accion === "registro" ? "El cliente" : "Sistema"),
  }));
}

export const codigoTarjeta = (id: string) => `MAYE-${id.slice(0, 8).toUpperCase()}`;
