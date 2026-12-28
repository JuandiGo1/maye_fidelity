"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";

export type Seccion = { href: string; etiqueta: string; icono: "inicio" | "caja" | "clientes" | "calendario" | "marketing" };

const ICONOS: Record<Seccion["icono"], React.ReactNode> = {
  inicio: <><path d="M4 11.5 12 5l8 6.5" /><path d="M6 10.5V19a1 1 0 0 0 1 1h3.5v-5h3v5H17a1 1 0 0 0 1-1v-8.5" /></>,
  caja: <><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" /><path d="M7 12h10" /></>,
  clientes: <><circle cx="9" cy="8" r="3.2" /><path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5" /><circle cx="17.5" cy="9" r="2.4" /><path d="M16.5 14.3c2.6-.3 4.4 1.2 4.9 4.2" /></>,
  calendario: <><rect x="4" y="5" width="16" height="15" rx="2.5" /><path d="M4 10h16M9 3v4M15 3v4" /></>,
  marketing: <><path d="M4 10v4a1 1 0 0 0 1 1h3l7 4V5L8 9H5a1 1 0 0 0-1 1Z" /><path d="M18.5 9.5a4 4 0 0 1 0 5" /></>,
};

// Mientras carga la pestaña, el contenido del enlace parpadea suavemente
function Contenido({ children }: { children: React.ReactNode }) {
  const { pending } = useLinkStatus();
  return <span className={`contents ${pending ? "[&>*]:animate-pulse" : ""}`}>{children}</span>;
}

export default function NavLinks({ secciones, orientacion }: { secciones: Seccion[]; orientacion: "vertical" | "horizontal" }) {
  const ruta = usePathname();
  const vertical = orientacion === "vertical";
  return (
    <ul className={vertical ? "space-y-1" : "grid auto-cols-fr grid-flow-col"}>
      {secciones.map((s) => {
        const activa = ruta === s.href || ruta.startsWith(`${s.href}/`);
        return (
          <li key={s.href}>
            <Link
              href={s.href}
              aria-current={activa ? "page" : undefined}
              className={
                vertical
                  ? `flex items-center gap-3 rounded-full px-4 py-2.5 font-display text-lg font-semibold transition-colors ${activa ? "bg-tomato text-white" : "text-charcoal hover:bg-beige/70"}`
                  : `flex flex-col items-center gap-0.5 py-2 text-xs font-semibold ${activa ? "text-tomato" : "text-charcoal/70"}`
              }
            >
              <Contenido>
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {ICONOS[s.icono]}
                </svg>
                <span>{s.etiqueta}</span>
              </Contenido>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
