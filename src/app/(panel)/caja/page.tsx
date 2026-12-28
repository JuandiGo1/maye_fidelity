import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { ClienteCajaSkeleton } from "@/components/Skeleton";
import Scanner from "./Scanner";
import { buscarCliente } from "./actions";

// /caja?cliente=<id> abre directamente la tarjeta de ese cliente para sumar sellos o canjear.
async function Inicial({ searchParams }: { searchParams: Promise<{ cliente?: string }> }) {
  await connection();
  const { cliente } = await searchParams;
  const inicial = cliente ? await buscarCliente(cliente) : null;
  return <Scanner key={cliente ?? "lector"} inicial={inicial} />;
}

export const metadata: Metadata = { title: "Caja" };

export default function Caja({ searchParams }: { searchParams: Promise<{ cliente?: string }> }) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md p-4 md:max-w-4xl md:py-8"><ClienteCajaSkeleton /></div>}>
      <Inicial searchParams={searchParams} />
    </Suspense>
  );
}
