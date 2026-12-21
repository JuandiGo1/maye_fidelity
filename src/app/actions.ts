"use server";

import { redirect } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { registroSchema } from "@/lib/validation";

export type RegistroState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
} | null;

// React 19 vacía el formulario tras cada action: devolvemos lo escrito para repoblarlo si hay error.
const CAMPOS = ["nombre", "celular", "email", "fecha_nacimiento", "acepta_datos", "acepta_marketing"];
const valores = (form: FormData) =>
  Object.fromEntries(CAMPOS.map((k) => [k, typeof form.get(k) === "string" ? (form.get(k) as string) : ""]));

export async function registrar(_prev: RegistroState, form: FormData): Promise<RegistroState> {
  const parsed = registroSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] = i.message;
    return { fieldErrors, values: valores(form) };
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
      return { error: "Este celular ya está registrado. Pide ayuda en caja para recuperar tu tarjeta.", values: valores(form) };
    }
    console.error("registrar:", error.message);
    return { error: "No pudimos registrarte. Intenta de nuevo.", values: valores(form) };
  }

  const { error: cardErr } = await sb.from("cards").insert({ customer_id: customer.id });
  if (!cardErr) await sb.from("audit_log").insert({ customer_id: customer.id, actor_id: null, accion: "registro", detalle: {} });
  if (cardErr) {
    await sb.from("customers").delete().eq("id", customer.id);
    console.error("registrar card:", cardErr.message);
    return { error: "No pudimos crear tu tarjeta. Intenta de nuevo.", values: valores(form) };
  }

  redirect(`/tarjeta/${customer.id}`);
}
