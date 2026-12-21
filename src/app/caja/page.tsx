import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getStaff } from "@/lib/staff";
import { logout } from "../login/actions";
import Scanner from "./Scanner";

async function Contenido() {
  const staff = await getStaff();
  if (!staff) redirect("/login");
  return (
    <main id="contenido">
      <header className="bg-tomato text-white">
        <div className="mx-auto flex max-w-md items-center justify-between p-4 md:max-w-4xl">
          <h1 className="font-display text-lg font-semibold md:text-xl">Caja · {staff.nombre}</h1>
          <form action={logout}>
            <button className="rounded-full px-3 py-1 text-sm underline hover:bg-white/15 focus-visible:outline-white">Salir</button>
          </form>
        </div>
      </header>
      <Scanner />
    </main>
  );
}

export default function Caja() {
  return (
    <Suspense fallback={<p className="p-6 text-center font-display">Cargando…</p>}>
      <Contenido />
    </Suspense>
  );
}
