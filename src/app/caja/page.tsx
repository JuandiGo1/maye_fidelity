import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getStaff } from "@/lib/staff";
import { logout } from "../login/actions";
import Scanner from "./Scanner";

async function Contenido() {
  const staff = await getStaff();
  if (!staff) redirect("/login");
  return (
    <main>
      <header className="flex items-center justify-between border-b p-4">
        <span className="font-semibold">Caja · {staff.nombre}</span>
        <form action={logout}><button className="text-sm text-neutral-600 underline">Salir</button></form>
      </header>
      <Scanner />
    </main>
  );
}

export default function Caja() {
  return (
    <Suspense fallback={<p className="p-6 text-center">Cargando…</p>}>
      <Contenido />
    </Suspense>
  );
}
