"use client";

import { useState } from "react";
import Link from "next/link";

// Link público de la tarjeta del cliente (sirve para recuperarla si la perdió).
export default function CopiarLink({ id, nombre, celular, compacto = false }: { id: string; nombre: string; celular: string; compacto?: boolean }) {
  const [estado, setEstado] = useState<"" | "copiado" | "error">("");
  const url = () => `${window.location.origin}/tarjeta/${id}`;

  async function copiar() {
    try {
      await navigator.clipboard.writeText(url());
      setEstado("copiado");
    } catch {
      window.prompt("Copia el link de la tarjeta:", url());
      setEstado("error");
    }
    setTimeout(() => setEstado(""), 2500);
  }

  const whatsapp = () => {
    const texto = `Hola ${nombre.split(" ")[0]}, esta es tu tarjeta de fidelidad de Maye Pizzas: ${url()}`;
    window.open(`https://wa.me/57${celular}?text=${encodeURIComponent(texto)}`, "_blank", "noopener");
  };

  const base = "rounded-full border-2 border-charcoal font-display font-semibold hover:brightness-95";
  if (compacto) {
    return (
      <button type="button" onClick={copiar} aria-label={`Copiar link de ${nombre}`} className={`${base} group relative bg-cheese px-3 py-1 text-sm md:grid md:size-10 md:place-items-center md:p-0`}>
        <span className="md:hidden" aria-live="polite">{estado === "copiado" ? "¡Copiado!" : "Copiar link"}</span>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="hidden size-5 md:block" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {estado === "copiado" ? <path d="M5 13l4 4L19 7" /> : <><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h9" /></>}
        </svg>
        <span role="tooltip" className="pointer-events-none absolute -top-9 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-charcoal px-2 py-1 text-xs text-white md:group-hover:block md:group-focus-visible:block">{estado === "copiado" ? "¡Copiado!" : "Copiar link"}</span>
      </button>
    );
  }
  return (
    <section aria-label="Link de la tarjeta" className="rounded-3xl border border-beige bg-white p-4">
      <h3 className="font-display text-lg font-semibold">Link de la tarjeta</h3>
      <p className="mt-1 text-sm text-charcoal/70">Compártelo con el cliente para que recupere su tarjeta.</p>
      <div className="mt-3 flex flex-wrap gap-2" aria-live="polite">
        <button type="button" onClick={copiar} className={`${base} bg-cheese px-4 py-2`}>
          {estado === "copiado" ? "¡Link copiado!" : "Copiar link"}
        </button>
        <button type="button" onClick={whatsapp} className={`${base} bg-white px-4 py-2`}>Enviar por WhatsApp</button>
        <Link href={`/caja?cliente=${id}`} className={`${base} bg-white px-4 py-2`}>Abrir en caja</Link>
      </div>
    </section>
  );
}
