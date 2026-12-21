import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type Staff = { id: string; nombre: string; rol: "cajero" | "admin" };

// Devuelve el staff activo de la sesión actual, o null.
export async function getStaff(): Promise<Staff | null> {
  const sb = await supabaseServer();
  const { data } = await sb.auth.getUser();
  if (!data.user) return null;
  const { data: s } = await supabaseAdmin()
    .from("staff_users")
    .select("id,nombre,rol,activo")
    .eq("id", data.user.id)
    .maybeSingle();
  return s && s.activo ? { id: s.id, nombre: s.nombre, rol: s.rol } : null;
}

/** Para Server Actions: staff activo con alguno de los roles permitidos, o null. */
export async function staffConRol(...roles: Staff["rol"][]): Promise<Staff | null> {
  const s = await getStaff();
  return s && roles.includes(s.rol) ? s : null;
}
