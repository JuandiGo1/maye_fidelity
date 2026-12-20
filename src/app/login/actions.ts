"use server";

import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";

export async function login(_prev: string | null, form: FormData): Promise<string | null> {
  const sb = await supabaseServer();
  const { error } = await sb.auth.signInWithPassword({
    email: String(form.get("email") ?? ""),
    password: String(form.get("password") ?? ""),
  });
  if (error) return "Correo o contraseña incorrectos";
  const next = String(form.get("next") ?? "/caja");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/caja");
}

export async function logout() {
  const sb = await supabaseServer();
  await sb.auth.signOut();
  redirect("/login");
}
