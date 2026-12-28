import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getStaff } from "@/lib/staff";
import { logout } from "../login/actions";
import { PanelSkeleton } from "@/components/Skeleton";
import NavLinks, { type Seccion } from "./NavLinks";

const SECCIONES: (Seccion & { roles: ("cajero" | "admin")[] })[] = [
  { href: "/inicio", etiqueta: "Inicio", icono: "inicio", roles: ["cajero", "admin"] },
  { href: "/caja", etiqueta: "Caja", icono: "caja", roles: ["cajero", "admin"] },
  { href: "/clientes", etiqueta: "Clientes", icono: "clientes", roles: ["cajero", "admin"] },
  { href: "/calendario", etiqueta: "Calendario", icono: "calendario", roles: ["cajero", "admin"] },
  { href: "/marketing", etiqueta: "Marketing", icono: "marketing", roles: ["admin"] },
];

async function Panel({ children }: { children: React.ReactNode }) {
  await connection();
  const staff = await getStaff();
  if (!staff) redirect("/login");
  const secciones = SECCIONES.filter((s) => s.roles.includes(staff.rol)).map(({ href, etiqueta, icono }) => ({ href, etiqueta, icono }));
  const salir = (
    <form action={logout}>
      <button className="rounded-full px-3 py-1 text-sm underline hover:bg-black/5 md:hover:bg-beige/70">Salir</button>
    </form>
  );

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[16rem_1fr]">
      {/* Menú lateral (escritorio y tablet) */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-beige bg-cream p-4 md:flex">
        <Image src="/brand/logo-circle.png" alt="Maye Pizzas" width={96} height={96} priority className="mx-auto" translate="no" />
        <nav aria-label="Secciones" className="mt-4 flex-1"><NavLinks secciones={secciones} orientacion="vertical" /></nav>
        <div className="rounded-2xl border border-beige bg-white p-3">
          <p className="truncate font-display font-semibold">{staff.nombre}</p>
          <p className="text-sm text-charcoal/70">{staff.rol === "admin" ? "Administrador" : "Cajero"}</p>
          <div className="-ml-3 mt-1">{salir}</div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* Barra superior (móvil) */}
        <header className="flex items-center justify-between bg-tomato px-4 py-2 text-white md:hidden">
          <p className="truncate font-display text-lg font-semibold">{staff.nombre}</p>
          <div className="[&_button]:text-white [&_button]:hover:bg-white/15">{salir}</div>
        </header>

        <main id="contenido" className="min-w-0 flex-1 pb-24 md:pb-10">{children}</main>

        {/* Navegación inferior (móvil) */}
        <nav aria-label="Secciones" className="fixed inset-x-0 bottom-0 z-40 border-t border-beige bg-white md:hidden">
          <NavLinks secciones={secciones} orientacion="horizontal" />
        </nav>
      </div>
    </div>
  );
}

export const metadata: Metadata = { robots: { index: false, follow: false } }; // el panel del personal no debe aparecer en buscadores

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Panel>{children}</Panel>
    </Suspense>
  );
}
