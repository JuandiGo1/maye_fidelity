"use server";

import { revalidatePath } from "next/cache";
import { getStaff } from "@/lib/staff";
import { sincronizarWallet, walletConfigurado } from "@/lib/wallet";

export async function actualizarWallet(): Promise<{ ok: boolean; mensaje: string }> {
  if (!(await getStaff())) return { ok: false, mensaje: "Tu sesión expiró. Vuelve a ingresar." };
  if (!walletConfigurado()) return { ok: false, mensaje: "Google Wallet no está configurado." };
  try {
    const r = await sincronizarWallet();
    revalidatePath("/inicio");
    return { ok: true, mensaje: `Listo: ${r.guardadas} de ${r.revisados} tarjetas están guardadas en Wallet.` };
  } catch {
    return { ok: false, mensaje: "No se pudo consultar a Google. Intenta de nuevo." };
  }
}
