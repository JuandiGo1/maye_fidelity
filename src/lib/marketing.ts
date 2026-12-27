import { supabaseAdmin } from "./supabase/admin";

export type Audiencia = "todos" | "cumpleanos_hoy";

/** Fecha de hoy en Colombia como YYYY-MM-DD. */
export const hoyBogota = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date());

/** Clientes que aceptaron recibir ofertas (nunca se envía a quien no dio su permiso). */
export async function destinatarios(audiencia: Audiencia) {
  const { data, error } = await supabaseAdmin()
    .from("customers")
    .select("id, nombre, fecha_nacimiento")
    .eq("acepta_marketing", true);
  if (error) throw new Error(error.message);
  if (audiencia === "todos") return data ?? [];

  const hoy = hoyBogota();
  const [y, m, d] = hoy.split("-").map(Number);
  const bisiesto = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  return (data ?? []).filter((c) => {
    const [, mc, dc] = c.fecha_nacimiento.split("-").map(Number);
    const dia = mc === 2 && dc === 29 && !bisiesto ? 28 : dc;
    return mc === m && dia === d;
  });
}

/** Dispositivos con avisos web activos de esos clientes. */
export async function suscripcionesDe(customerIds: string[]) {
  if (customerIds.length === 0) return [];
  const { data, error } = await supabaseAdmin()
    .from("push_subscriptions")
    .select("id, customer_id, endpoint, p256dh, auth")
    .in("customer_id", customerIds);
  if (error) throw new Error(error.message);
  return data ?? [];
}
