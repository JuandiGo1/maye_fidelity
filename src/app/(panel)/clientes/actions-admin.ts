"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { staffConRol } from "@/lib/staff";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { desactivarTarjeta, sincronizarTarjeta } from "@/lib/wallet";

export type AdminState = { ok?: boolean; aviso?: string; error?: string } | null;

const quitarSchema = z.object({
  id: z.uuid(),
  cantidad: z.coerce.number().int().min(1, "Indica cuántos sellos quitar.").max(10),
  motivo: z.string().trim().min(3, "Escribe el motivo (queda en el historial).").max(120, "Máximo 120 caracteres."),
});

export async function quitarSellos(_prev: AdminState, form: FormData): Promise<AdminState> {
  const staff = await staffConRol("admin");
  if (!staff) return { error: "Solo el administrador puede quitar sellos." };
  const p = quitarSchema.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: p.error.issues[0].message };

  const { data, error } = await supabaseAdmin().rpc("quitar_sellos", {
    p_customer_id: p.data.id, p_staff_id: staff.id, p_cantidad: p.data.cantidad, p_motivo: p.data.motivo,
  });
  if (error || !data) {
    console.error("quitarSellos:", error?.message);
    return { error: "No se pudo quitar. Intenta de nuevo." };
  }
  const r = data as { ok: boolean; error?: string; sellos?: number; hito?: number };
  if (!r.ok) {
    if (r.error === "cantidad_invalida") return { error: `Solo puedes quitar entre 1 y ${r.sellos} sellos.` };
    if (r.error === "canje_vigente") return { error: `Ya se canjeó el premio de ${r.hito} sellos en este ciclo: la tarjeta no puede quedar con menos de ${r.hito} sellos.` };
    return { error: "No encontramos al cliente." };
  }

  after(() => sincronizarTarjeta(p.data.id));
  revalidatePath("/clientes");
  revalidatePath(`/clientes/${p.data.id}`);
  return { ok: true, aviso: `Listo: la tarjeta quedó con ${r.sellos} de 10 sellos.` };
}

export async function eliminarCliente(_prev: AdminState, form: FormData): Promise<AdminState> {
  const staff = await staffConRol("admin");
  if (!staff) return { error: "Solo el administrador puede eliminar clientes." };
  const id = String(form.get("id") ?? "");
  if (!z.uuid().safeParse(id).success) return { error: "Cliente no válido." };
  if (String(form.get("confirmacion") ?? "").trim().toUpperCase() !== "ELIMINAR") return { error: "Escribe ELIMINAR para confirmar." };

  const sb = supabaseAdmin();
  const { data: card } = await sb.from("cards").select("sellos").eq("customer_id", id).maybeSingle();
  const { data: existe } = await sb.from("customers").select("id").eq("id", id).maybeSingle();
  if (!existe) return { error: "No encontramos al cliente." };

  // Constancia sin datos personales; el resto (tarjeta, sellos, canjes, historial) se borra en cascada.
  await sb.from("eliminaciones").insert({ customer_id: id, actor_id: staff.id, sellos: card?.sellos ?? 0 });
  const { error } = await sb.from("customers").delete().eq("id", id);
  if (error) {
    console.error("eliminarCliente:", error.message);
    return { error: "No se pudo eliminar. Intenta de nuevo." };
  }

  after(() => desactivarTarjeta(id));
  revalidatePath("/clientes");
  redirect("/clientes");
}
