"use server";

import { redirect } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { registroSchema } from "@/lib/validation";

export type RegistroState = { error?: string; fieldErrors?: Record<string, string> } | null;

export async function registrar(_prev: RegistroState, form: FormData): Promise<RegistroState> {
  const parsed = registroSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] = i.message;
    return { fieldErrors };
  }
  const v = parsed.data;
  const sb = supabaseAdmin();

  const { data: customer, error } = await sb
    .from("customers")
    .insert({
      nombre: v.nombre,
      celular: v.celular,
      email: v.email || null,
      fecha_nacimiento: v.fecha_nacimiento,
      acepta_marketing: v.acepta_marketing === "on",
    })
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505") {
      // Celular ya registrado: no se revela la tarjeta existente (evita que un tercero la reclame).
      return { error: "Este celular ya está registrado. Pide ayuda en caja para recuperar tu tarjeta." };
    }
    console.error("registrar:", error.message);
    return { error: "No pudimos registrarte. Intenta de nuevo." };
  }

  const { error: cardErr } = await sb.from("cards").insert({ customer_id: customer.id });
  if (cardErr) {
    await sb.from("customers").delete().eq("id", customer.id);
    console.error("registrar card:", cardErr.message);
    return { error: "No pudimos crear tu tarjeta. Intenta de nuevo." };
  }

  redirect(`/tarjeta/${customer.id}`);
}
