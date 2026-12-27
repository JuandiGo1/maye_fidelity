"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { staffConRol } from "@/lib/staff";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { clienteSchema } from "@/lib/validation";
import { sincronizarTarjeta } from "@/lib/wallet";

export type EdicionState = {
  ok?: boolean;
  aviso?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
} | null;

const ETIQUETAS: Record<string, string> = {
  nombre: "nombre", celular: "celular", email: "correo",
  fecha_nacimiento: "cumpleaños", acepta_marketing: "permiso de ofertas",
};
const CAMPOS = ["nombre", "celular", "email", "fecha_nacimiento", "acepta_marketing"];
const valores = (form: FormData) =>
  Object.fromEntries(CAMPOS.map((k) => [k, typeof form.get(k) === "string" ? (form.get(k) as string) : ""]));

export async function editarCliente(_prev: EdicionState, form: FormData): Promise<EdicionState> {
  const staff = await staffConRol("cajero", "admin");
  if (!staff) return { error: "Tu sesión expiró. Vuelve a ingresar." };

  const id = String(form.get("id") ?? "");
  if (!z.uuid().safeParse(id).success) return { error: "Cliente no válido." };

  const parsed = clienteSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] = i.message;
    return { fieldErrors, values: valores(form) };
  }
  const v = parsed.data;
  const sb = supabaseAdmin();

  const { data: antes } = await sb.from("customers")
    .select("nombre, celular, email, fecha_nacimiento, acepta_marketing").eq("id", id).maybeSingle();
  if (!antes) return { error: "No encontramos al cliente." };

  const nuevo = {
    nombre: v.nombre,
    celular: v.celular,
    email: v.email || null,
    fecha_nacimiento: v.fecha_nacimiento,
    // El consentimiento de ofertas lo da el cliente: el personal solo puede retirarlo, nunca activarlo.
    acepta_marketing: antes.acepta_marketing && v.acepta_marketing === "on",
  };

  const cambios: Record<string, [unknown, unknown]> = {};
  for (const k of Object.keys(nuevo) as (keyof typeof nuevo)[]) {
    if (nuevo[k] !== antes[k]) cambios[k] = [antes[k], nuevo[k]];
  }
  if (Object.keys(cambios).length === 0) return { ok: true, aviso: "No había cambios por guardar.", values: valores(form) };

  const { error } = await sb.from("customers").update(nuevo).eq("id", id);
  if (error) {
    if (error.code === "23505") return { fieldErrors: { celular: "Ese celular ya pertenece a otro cliente." }, values: valores(form) };
    console.error("editarCliente:", error.message);
    return { error: "No se pudo guardar. Intenta de nuevo.", values: valores(form) };
  }

  await sb.from("audit_log").insert({
    customer_id: id, actor_id: staff.id, accion: "edicion",
    detalle: { resumen: Object.keys(cambios).map((k) => ETIQUETAS[k]).join(", "), cambios },
  });

  // Si retiran el permiso de ofertas, también se apagan los avisos del celular
  if (cambios.acepta_marketing && !nuevo.acepta_marketing) await sb.from("push_subscriptions").delete().eq("customer_id", id);

  if (cambios.nombre) after(() => sincronizarTarjeta(id)); // el nombre también va en la tarjeta de Wallet
  revalidatePath("/clientes");
  revalidatePath(`/clientes/${id}`);
  return { ok: true, aviso: "Cambios guardados.", values: valores(form) };
}
