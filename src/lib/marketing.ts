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
