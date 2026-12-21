import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getStaff } from "@/lib/staff";

async function Contenido() {
  await connection();
  const staff = await getStaff();
  if (staff?.rol !== "admin") redirect("/caja"); // Marketing es solo para el administrador
  return (
    <div className="mx-auto max-w-5xl p-4 md:p-8">
      <h1 className="text-2xl font-bold md:text-3xl">Marketing</h1>
      <p className="mt-2 text-charcoal/70">Aquí armarás ofertas y mensajes para tus clientes. Se construye después del calendario.</p>
    </div>
  );
}

export default function Marketing() {
  return <Suspense fallback={null}><Contenido /></Suspense>;
}
