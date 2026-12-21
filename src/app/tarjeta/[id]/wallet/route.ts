import { NextResponse } from "next/server";
import { z } from "zod";
import { enlaceGuardar, walletConfigurado } from "@/lib/wallet";

// GET /tarjeta/<id>/wallet → crea/actualiza la tarjeta del cliente en Wallet y lo envía a guardarla.
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const volver = new URL(`/tarjeta/${id}`, req.url);
  if (!z.uuid().safeParse(id).success) return NextResponse.redirect(new URL("/", req.url));
  if (!walletConfigurado()) return NextResponse.redirect(`${volver}?wallet=error`);
  try {
    return NextResponse.redirect(await enlaceGuardar(id));
  } catch (e) {
    console.error("wallet:", e instanceof Error ? e.message : e);
    return NextResponse.redirect(`${volver}?wallet=error`);
  }
}
