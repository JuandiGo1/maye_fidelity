"use server";

import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/admin";

const subSchema = z.object({
  id: z.uuid(),
  endpoint: z.url().max(1000),
  p256dh: z.string().min(10).max(200),
  auth: z.string().min(10).max(100),
});

/** El cliente activa los avisos en este dispositivo. Solo si aceptó recibir ofertas. */
export async function guardarSuscripcion(input: { id: string; endpoint: string; p256dh: string; auth: string }) {
  const p = subSchema.safeParse(input);
  if (!p.success) return { ok: false as const, error: "No pudimos activar los avisos." };
  const sb = supabaseAdmin();
  const { data: c } = await sb.from("customers").select("acepta_marketing").eq("id", p.data.id).maybeSingle();
  if (!c?.acepta_marketing) return { ok: false as const, error: "No has aceptado recibir ofertas." };
  const { error } = await sb.from("push_subscriptions").upsert(
    { customer_id: p.data.id, endpoint: p.data.endpoint, p256dh: p.data.p256dh, auth: p.data.auth },
    { onConflict: "endpoint" },
  );
  if (error) {
    console.error("guardarSuscripcion:", error.message);
    return { ok: false as const, error: "No pudimos activar los avisos. Intenta de nuevo." };
  }
  return { ok: true as const };
}

export async function quitarSuscripcion(input: { id: string; endpoint: string }) {
  if (!z.uuid().safeParse(input.id).success || !z.url().safeParse(input.endpoint).success) return { ok: false as const };
  await supabaseAdmin().from("push_subscriptions").delete().eq("customer_id", input.id).eq("endpoint", input.endpoint);
  return { ok: true as const };
}
