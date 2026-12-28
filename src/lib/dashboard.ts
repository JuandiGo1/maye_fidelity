import { supabaseAdmin } from "./supabase/admin";
import { hoyBogota } from "./marketing";

export type Cumple = { id: string; nombre: string; dia: number; mes: number; dias: number; edad: number };
export type Rank = { customer_id: string; nombre: string; total: number };

const esBisiesto = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

/** Próximos cumpleaños a partir de hoy (los de hoy cuentan como "0 días"). */
function proximosCumples(
  clientes: { id: string; nombre: string; fecha_nacimiento: string }[],
  hoy: string,
  limite: number,
): Cumple[] {
  const [y, m, d] = hoy.split("-").map(Number);
  const hoyMs = Date.UTC(y, m - 1, d);
  return clientes
    .map((c) => {
      const [ya, ma, da] = c.fecha_nacimiento.split("-").map(Number);
      const ajustar = (anio: number) => (ma === 2 && da === 29 && !esBisiesto(anio) ? 28 : da);
      let anio = y;
      let ms = Date.UTC(anio, ma - 1, ajustar(anio));
      if (ms < hoyMs) { anio = y + 1; ms = Date.UTC(anio, ma - 1, ajustar(anio)); }
      return { id: c.id, nombre: c.nombre, dia: ajustar(anio), mes: ma, dias: Math.round((ms - hoyMs) / 86_400_000), edad: anio - ya };
    })
    .sort((a, b) => a.dias - b.dias || a.nombre.localeCompare(b.nombre, "es"))
    .slice(0, limite);
}

export async function datosDashboard() {
  const sb = supabaseAdmin();
  const hoy = hoyBogota();
  const [y, m] = hoy.split("-").map(Number);
  const desde = `${y}-${String(m).padStart(2, "0")}-01`;
  const hasta = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);

  const [resumen, mes, top, clientes] = await Promise.all([
    sb.rpc("resumen_dashboard"),
    sb.rpc("ranking_sellos", { p_desde: desde, p_hasta: hasta, p_limite: 1 }),
    sb.rpc("ranking_sellos", { p_limite: 5 }),
    sb.from("customers").select("id, nombre, fecha_nacimiento"),
  ]);

  // Cliente del mes: datos completos del que más sellos recibió este mes
  const ganador = ((mes.data ?? []) as Rank[])[0] ?? null;
  let clienteDelMes: null | { id: string; nombre: string; celular: string; sellosMes: number; sellosActuales: number; sellosTotal: number; desde: string } = null;
  if (ganador) {
    const [{ data: c }, { count }] = await Promise.all([
      sb.from("customers").select("id, nombre, celular, created_at, cards(sellos)").eq("id", ganador.customer_id).maybeSingle(),
      sb.from("stamps").select("*", { count: "exact", head: true }).eq("customer_id", ganador.customer_id),
    ]);
    if (c) {
      const card = (Array.isArray(c.cards) ? c.cards[0] : c.cards) as { sellos: number } | null;
      clienteDelMes = { id: c.id, nombre: c.nombre, celular: c.celular, sellosMes: ganador.total, sellosActuales: card?.sellos ?? 0, sellosTotal: count ?? 0, desde: c.created_at };
    }
  }

  const r = (resumen.data ?? {}) as { registrados?: number; con_wallet?: number; con_avisos?: number; verificada_at?: string | null };
  return {
    registrados: r.registrados ?? 0,
    conWallet: r.con_wallet ?? 0,
    conAvisos: r.con_avisos ?? 0,
    walletVerificadaAt: r.verificada_at ?? null,
    clienteDelMes,
    top: (top.data ?? []) as Rank[],
    cumples: proximosCumples(clientes.data ?? [], hoy, 5),
  };
}
