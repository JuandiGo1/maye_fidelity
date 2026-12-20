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
    <div className="mx-auto max-w-md p-4">
      {!estado && (
        <>
          <div id="lector" className="overflow-hidden rounded-xl" />
          <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (manual) buscar(manual); }}>
            <input value={manual} onChange={(e) => setManual(e.target.value)} placeholder="o pega el código" className="flex-1 rounded-lg border px-3 py-2" />
            <button className="rounded-lg bg-neutral-800 px-4 text-white">Buscar</button>
          </form>
        </>
      )}

      {estado && !estado.ok && <p className="rounded-lg bg-red-50 p-3 text-red-700">{estado.error}</p>}

      {estado?.ok && (
        <div className="space-y-4">
          {estado.aviso && <p className="rounded-lg bg-amber-50 p-3 text-amber-900">{estado.aviso}</p>}
          <div>
            <h2 className="text-xl font-bold">{estado.nombre}</h2>
            <p className="text-neutral-600">{estado.sellos} de 10 sellos</p>
          </div>
          <button disabled={pending} onClick={() => start(async () => setEstado(await sumarSello(estado.customerId)))}
            className="w-full rounded-lg bg-red-600 py-4 text-lg font-semibold text-white disabled:opacity-60">
            Sumar sello
          </button>
          {estado.premios.map((p) => (
            <div key={p.tier_id} className="rounded-lg border p-3">
              <p className="font-semibold">🎁 Premio disponible ({p.sellos} sellos)</p>
              <div className="mt-2 grid gap-2">
                {p.opciones.map((o) => (
                  <button key={o.id} disabled={pending}
                    onClick={() => { if (confirm(`¿Canjear ${o.producto}?`)) start(async () => setEstado(await canjear(estado.customerId, o.id))); }}
                    className="rounded-lg bg-green-600 py-2 text-white disabled:opacity-60">{o.producto}</button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {estado && (
        <button onClick={() => setEstado(null)} className="mt-4 w-full rounded-lg border py-3">Siguiente cliente</button>
      )}
    </div>
  );
}
