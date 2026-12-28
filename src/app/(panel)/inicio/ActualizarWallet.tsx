"use client";

import { useState, useTransition } from "react";
import Spinner from "@/components/Spinner";
import { actualizarWallet } from "./actions";

export default function ActualizarWallet() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; mensaje: string } | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-3" aria-live="polite">
      <button type="button" disabled={pending} onClick={() => start(async () => setMsg(await actualizarWallet()))} className="btn btn-tertiary !w-auto px-4 !py-1.5 !text-base">
        {pending && <Spinner />}{pending ? "Consultando a Google…" : "Actualizar datos de Wallet"}
      </button>
      {msg && <p role={msg.ok ? "status" : "alert"} className={`text-sm font-semibold ${msg.ok ? "" : "text-tomato"}`}>{msg.mensaje}</p>}
    </div>
  );
}
