"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Html5Qrcode } from "html5-qrcode";
import Spinner from "@/components/Spinner";
import { buscarCliente, sumarSello, canjear, type Resumen } from "./actions";
import ClienteResultado from "./ClienteResultado";

type Estado = (Resumen & { aviso?: string }) | null;

export default function Scanner({ inicial = null }: { inicial?: Resumen | null }) {
  const router = useRouter();
  const [estado, setEstado] = useState<Estado>(inicial);
  const [pending, start] = useTransition();
  const [manual, setManual] = useState("");

  const buscar = (id: string) => start(async () => setEstado(await buscarCliente(id)));

  useEffect(() => {
    if (estado) return; // pausa la cámara mientras se atiende a un cliente
    const s = new Html5Qrcode("lector");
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
    <div className="mx-auto max-w-md p-4 md:max-w-4xl md:py-8">
      {!estado && (
        <div className="mx-auto max-w-md">
          <div id="lector" role="region" aria-label="Lector de códigos QR" className="overflow-hidden rounded-3xl" />
          <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (manual) buscar(manual); }}>
            <input value={manual} onChange={(e) => setManual(e.target.value)} aria-label="Código del cliente" placeholder="O pega el código…"
              autoComplete="off" spellCheck={false} className="field mt-0 min-w-0 flex-1" />
            <button disabled={pending} className="btn btn-secondary !w-auto px-5">{pending && <Spinner />}{pending ? "Buscando…" : "Buscar cliente"}</button>
          </form>
        </div>
      )}

      <div aria-live="polite">
        {estado && !estado.ok && <p role="alert" className="mx-auto max-w-md rounded-2xl bg-tomato/10 p-3 font-semibold text-tomato">{estado.error}</p>}
      </div>

      {estado?.ok && (
        <ClienteResultado
          cliente={estado}
          aviso={estado.aviso}
          ocupado={pending}
          onSumar={() => start(async () => setEstado(await sumarSello(estado.customerId)))}
          onCanjear={(optionId, producto) => {
            if (confirm(`¿Canjear ${producto}?`)) start(async () => setEstado(await canjear(estado.customerId, optionId)));
          }}
        />
      )}

      {estado && (
        <button onClick={() => { setEstado(null); if (inicial) router.replace("/caja"); }} className="btn btn-tertiary mx-auto mt-4 md:max-w-sm">Siguiente cliente</button>
      )}
    </div>
  );
}
