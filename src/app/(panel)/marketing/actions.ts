"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { staffConRol } from "@/lib/staff";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { destinatarios, suscripcionesDe } from "@/lib/marketing";
import { enviarPush, pushConfigurado } from "@/lib/push";
import { enviarMensaje, walletConfigurado } from "@/lib/wallet";

export type EnvioState = {
  ok?: boolean;
  aviso?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
} | null;

const schema = z.object({
  titulo: z.string().trim().min(1, "Escribe un título.").max(40, "Máximo 40 caracteres."),
  mensaje: z.string().trim().min(1, "Escribe el mensaje.").max(250, "Máximo 250 caracteres."),
  audiencia: z.enum(["todos", "cumpleanos_hoy"]),
  vigencia: z.enum(["0", "1", "3", "7", "15", "30"]),
});

export async function enviarCampana(_prev: EnvioState, form: FormData): Promise<EnvioState> {
  const staff = await staffConRol("admin"); // Marketing es solo del administrador
  if (!staff) return { error: "Solo el administrador puede enviar mensajes." };

  const raw = Object.fromEntries(["titulo", "mensaje", "audiencia", "vigencia", "notificar", "canal_wallet", "canal_web"].map((k) => [k, String(form.get(k) ?? "")]));
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { fieldErrors, values: raw };
  }
  const { titulo, mensaje, audiencia } = parsed.data;
  const porWallet = raw.canal_wallet === "on";
  const porWeb = raw.canal_web === "on";
  if (!porWallet && !porWeb) return { error: "Elige al menos un canal: tarjeta de Wallet o avisos web.", values: raw };
  if (porWallet && !walletConfigurado()) return { error: "Google Wallet no está configurado.", values: raw };
  if (porWeb && !pushConfigurado()) return { error: "Los avisos web no están configurados.", values: raw };

  const dias = Number(parsed.data.vigencia);
  const venceEn = dias > 0 ? new Date(Date.now() + dias * 24 * 60 * 60 * 1000) : null; // 0 = sin vencimiento
  const notificar = raw.notificar === "on";

  const lista = await destinatarios(audiencia);
  if (lista.length === 0) return { error: "No hay clientes con permiso de ofertas para esa audiencia.", values: raw };
  const subs = porWeb ? await suscripcionesDe(lista.map((c) => c.id)) : [];
  if (porWeb && !porWallet && subs.length === 0) return { error: "Ninguno de esos clientes tiene los avisos web activados.", values: raw };

  const sb = supabaseAdmin();
  const { data: camp, error } = await sb
    .from("campaigns")
    .insert({
      created_by: staff.id, titulo, mensaje, audiencia, notificar, destinatarios: lista.length, vence_at: venceEn?.toISOString() ?? null,
      canal_wallet: porWallet, canal_web: porWeb,
    })
    .select("id")
    .single();
  if (error || !camp) return { error: "No se pudo registrar la campaña. Intenta de nuevo.", values: raw };

  // Wallet: de a 5 a la vez para no saturar la API de Google
  const conteo = { ok: 0, sin_tarjeta: 0, error: 0 };
  if (porWallet) {
    for (let i = 0; i < lista.length; i += 5) {
      const res = await Promise.all(lista.slice(i, i + 5).map((c) => enviarMensaje(c.id, { id: camp.id, titulo, texto: mensaje, notificar, venceEn })));
      for (const r of res) conteo[r]++;
    }
  }

  // Avisos web: la notificación caduca en el servidor de push a los días de vigencia (entre 1 y 28)
  const web = { ok: 0, error: 0 };
  if (porWeb) {
    const ttlSegundos = Math.min(Math.max(dias, 1), 28) * 24 * 60 * 60;
    for (let i = 0; i < subs.length; i += 10) {
      const res = await Promise.all(subs.slice(i, i + 10).map((s) => enviarPush(s, { title: titulo, body: mensaje, url: `/tarjeta/${s.customer_id}`, ttlSegundos })));
      for (const r of res) web[r]++;
    }
  }

  await sb.from("campaigns").update({ enviados: conteo.ok, sin_tarjeta: conteo.sin_tarjeta, fallidos: conteo.error, web_enviados: web.ok, web_fallidos: web.error }).eq("id", camp.id);
  revalidatePath("/marketing");

  const partes: string[] = [];
  if (porWallet) {
    partes.push(`Wallet: enviado a ${conteo.ok} ${conteo.ok === 1 ? "tarjeta" : "tarjetas"}.${conteo.sin_tarjeta ? ` ${conteo.sin_tarjeta} aún no la han guardado.` : ""}${conteo.error ? ` ${conteo.error} fallaron (Google limita a 3 notificaciones por tarjeta cada 24 horas).` : ""}`);
  }
  if (porWeb) partes.push(`Avisos web: enviado a ${web.ok} ${web.ok === 1 ? "dispositivo" : "dispositivos"}.${web.error ? ` ${web.error} fallaron.` : ""}`);
  return { ok: true, aviso: partes.join(" ") };
}
