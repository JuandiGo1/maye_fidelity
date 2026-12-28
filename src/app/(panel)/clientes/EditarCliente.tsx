"use client";

import { useActionState } from "react";
import Spinner from "@/components/Spinner";
import { editarCliente, type EdicionState } from "./actions";

type Cliente = { id: string; nombre: string; celular: string; email: string | null; fecha_nacimiento: string; acepta_marketing: boolean };

export default function EditarCliente({ cliente }: { cliente: Cliente }) {
  const [state, action, pending] = useActionState<EdicionState, FormData>(editarCliente, null);
  const fe = state?.fieldErrors ?? {};
  const v = state?.values;
  const err = (k: string) => (fe[k] ? <p id={`${k}-error`} className="mt-1 text-sm font-semibold text-tomato">{fe[k]}</p> : null);
  const a11y = (k: string) => ({ "aria-invalid": fe[k] ? true : undefined, "aria-describedby": fe[k] ? `${k}-error` : undefined });

  return (
    <form action={action} key={state ? JSON.stringify(state.values) : "inicial"} noValidate className="grid gap-4 rounded-3xl border border-beige bg-white p-4 sm:grid-cols-2">
      <h3 className="font-display text-lg font-semibold sm:col-span-2">Datos del cliente</h3>
      <input type="hidden" name="id" value={cliente.id} />
      <label className="block">
        <span className="text-sm font-semibold">Nombre</span>
        <input name="nombre" required autoComplete="off" defaultValue={v?.nombre ?? cliente.nombre} className="field" {...a11y("nombre")} />
        {err("nombre")}
      </label>
      <label className="block">
        <span className="text-sm font-semibold">Celular</span>
        <input name="celular" type="tel" inputMode="numeric" required autoComplete="off" spellCheck={false} defaultValue={v?.celular ?? cliente.celular} className="field" {...a11y("celular")} />
        {err("celular")}
      </label>
      <label className="block">
        <span className="text-sm font-semibold">Correo (opcional)</span>
        <input name="email" type="email" autoComplete="off" spellCheck={false} defaultValue={v?.email ?? cliente.email ?? ""} className="field" {...a11y("email")} />
        {err("email")}
      </label>
      <label className="block">
        <span className="text-sm font-semibold">Fecha de cumpleaños</span>
        <input name="fecha_nacimiento" type="date" required defaultValue={v?.fecha_nacimiento ?? cliente.fecha_nacimiento} className="field" {...a11y("fecha_nacimiento")} />
        {err("fecha_nacimiento")}
      </label>

      <div className="sm:col-span-2">
        {cliente.acepta_marketing ? (
          <label className="flex cursor-pointer gap-3 text-sm">
            <input name="acepta_marketing" type="checkbox" defaultChecked={v ? v.acepta_marketing === "on" : true} className="mt-0.5 h-5 w-5 shrink-0 accent-tomato" />
            <span>Recibe ofertas y saludo de cumpleaños. Desmarca para retirar su permiso.</span>
          </label>
        ) : (
          <p className="text-sm text-charcoal/70">No ha aceptado recibir ofertas. Solo el cliente puede dar ese permiso.</p>
        )}
      </div>

      <div className="space-y-3 sm:col-span-2" aria-live="polite">
        {state?.error && <p role="alert" className="rounded-2xl bg-tomato/10 p-3 text-sm font-semibold text-tomato">{state.error}</p>}
        {state?.ok && <p role="status" className="rounded-2xl bg-cheese p-3 text-sm font-semibold">{state.aviso}</p>}
        <button disabled={pending} className="btn btn-primary">{pending && <Spinner />}{pending ? "Guardando…" : "Guardar cambios"}</button>
      </div>
    </form>
  );
}
