"use client";

import { useState } from "react";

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
      <button type="button" onClick={copiar} className={`${base} bg-cheese px-3 py-1 text-sm`} aria-live="polite">
        {estado === "copiado" ? "¡Copiado!" : "Copiar link"}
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
        <a href={`/tarjeta/${id}`} target="_blank" rel="noopener" className={`${base} bg-white px-4 py-2`}>Abrir tarjeta</a>
      </div>
    </section>
  );
}
