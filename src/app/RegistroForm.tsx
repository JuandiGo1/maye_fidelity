"use client";

import { useActionState } from "react";
import { registrar, type RegistroState } from "./actions";

const input = "mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base";

export default function RegistroForm() {
  const [state, action, pending] = useActionState<RegistroState, FormData>(registrar, null);
  const fe = state?.fieldErrors ?? {};
  const err = (k: string) => (fe[k] ? <p className="mt-1 text-sm text-red-600">{fe[k]}</p> : null);

  return (
    <form action={action} className="space-y-4">
      <label className="block">
        <span className="text-sm font-medium">Nombre</span>
        <input name="nombre" required autoComplete="name" className={input} />
        {err("nombre")}
      </label>
      <label className="block">
        <span className="text-sm font-medium">Celular</span>
        <input name="celular" type="tel" inputMode="numeric" required autoComplete="tel" placeholder="3001234567" className={input} />
        {err("celular")}
      </label>
      <label className="block">
        <span className="text-sm font-medium">Correo (opcional)</span>
        <input name="email" type="email" autoComplete="email" className={input} />
        {err("email")}
      </label>
      <label className="block">
        <span className="text-sm font-medium">Fecha de cumpleaños</span>
        <input name="fecha_nacimiento" type="date" required className={input} />
        {err("fecha_nacimiento")}
      </label>

      <label className="flex gap-2 text-sm">
        <input name="acepta_datos" type="checkbox" required className="mt-1" />
        <span>
          Autorizo el tratamiento de mis datos personales para gestionar mi tarjeta de fidelidad, conforme a la Ley 1581 de 2012.
        </span>
      </label>
      {err("acepta_datos")}
      <label className="flex gap-2 text-sm">
        <input name="acepta_marketing" type="checkbox" className="mt-1" />
        <span>Quiero recibir ofertas y mi saludo de cumpleaños.</span>
      </label>

      {state?.error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}

      <button disabled={pending} className="w-full rounded-lg bg-red-600 py-3 font-semibold text-white disabled:opacity-60">
        {pending ? "Registrando…" : "Crear mi tarjeta"}
      </button>
    </form>
  );
}
