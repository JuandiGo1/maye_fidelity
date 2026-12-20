"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { buscarCliente, sumarSello, canjear, type Resumen } from "./actions";

type Estado = (Resumen & { aviso?: string }) | null;

export default function Scanner() {
  const [estado, setEstado] = useState<Estado>(null);
  const [pending, start] = useTransition();
  const scanner = useRef<Html5Qrcode | null>(null);
  const [manual, setManual] = useState("");

  const buscar = (id: string) => start(async () => setEstado(await buscarCliente(id)));

  useEffect(() => {
    if (estado) return; // pausa la cámara mientras se atiende a un cliente
    const s = new Html5Qrcode("lector");
    scanner.current = s;
    let activo = true;
    s.start({ facingMode: "environment" }, { fps: 10, qrbox: 240 }, (txt) => {
      if (!activo) return;
      activo = false;
      buscar(txt);
    }, () => {}).catch(() => {});
    return () => {
      activo = false;
      if (s.isScanning) s.stop().then(() => s.clear()).catch(() => {});
      else s.clear();
    };
  }, [estado]);

  return (
    <div className="mx-auto max-w-md p-4 md:max-w-xl md:py-8">
      {!estado && (
        <>
          <div id="lector" role="region" aria-label="Lector de códigos QR" className="overflow-hidden rounded-3xl" />
          <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (manual) buscar(manual); }}>
            <input value={manual} onChange={(e) => setManual(e.target.value)} aria-label="Código del cliente" placeholder="O pega el código…"
              autoComplete="off" spellCheck={false} className="field mt-0 min-w-0 flex-1" />
            <button disabled={pending} className="btn btn-secondary !w-auto px-5">Buscar cliente</button>
          </form>
        </>
      )}

      <div aria-live="polite">
      {estado && !estado.ok && <p role="alert" className="rounded-2xl bg-tomato/10 p-3 font-semibold text-tomato">{estado.error}</p>}

      {estado?.ok && (
        <div className="space-y-4">
          {estado.aviso && <p className="rounded-2xl bg-cheese p-3 font-semibold">{estado.aviso}</p>}
          <div>
            <h2 className="text-xl font-bold">{estado.nombre}</h2>
            <p className="text-charcoal/70">{estado.sellos} de 10 sellos</p>
          </div>
          <button disabled={pending} onClick={() => start(async () => setEstado(await sumarSello(estado.customerId)))}
            className="btn btn-primary !py-4 text-lg">
            {pending ? "Sumando…" : "Sumar sello"}
          </button>
          {estado.premios.map((p) => (
            <div key={p.tier_id} className="rounded-3xl border-2 border-cheese bg-white p-3">
              <p className="font-semibold"><span aria-hidden="true">🎁 </span>Premio disponible ({p.sellos} sellos)</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {p.opciones.map((o) => (
                  <button key={o.id} disabled={pending}
                    onClick={() => { if (confirm(`¿Canjear ${o.producto}?`)) start(async () => setEstado(await canjear(estado.customerId, o.id))); }}
                    className="btn btn-secondary !py-2.5">{o.producto}</button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      </div>

      {estado && (
        <button onClick={() => setEstado(null)} className="btn btn-tertiary mt-4">Siguiente cliente</button>
      )}
    </div>
  );
}
