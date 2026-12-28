"use client";

import { useActionState, useEffect, useRef } from "react";
import Spinner from "@/components/Spinner";
import { registrar, type RegistroState } from "./actions";

const check = "mt-0.5 h-5 w-5 shrink-0 accent-tomato";

export default function RegistroForm() {
  const [state, action, pending] = useActionState<RegistroState, FormData>(registrar, null);
  const ref = useRef<HTMLFormElement>(null);
  const fe = state?.fieldErrors ?? {};
  const v = state?.values ?? {};

  // Al fallar la validación, lleva el foco al primer campo con error.
  useEffect(() => {
    if (state?.fieldErrors) ref.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state]);

  const err = (k: string) =>
    fe[k] ? <p id={`${k}-error`} className="mt-1 text-sm font-semibold text-tomato">{fe[k]}</p> : null;
  const a11y = (k: string) => ({ "aria-invalid": fe[k] ? true : undefined, "aria-describedby": fe[k] ? `${k}-error` : undefined });

  return (
    // key: repuebla los campos (defaultValue) cuando el servidor devuelve lo que escribió el cliente
    <form ref={ref} key={state ? JSON.stringify(state.values) : "nuevo"} action={action} className="grid gap-4 md:grid-cols-2" noValidate>
      <label className="block">
        <span className="text-sm font-semibold">Nombre</span>
        <input name="nombre" required autoComplete="name" defaultValue={v.nombre} className="field" {...a11y("nombre")} />
        {err("nombre")}
      </label>
      <label className="block">
        <span className="text-sm font-semibold">Celular</span>
        <input name="celular" type="tel" inputMode="numeric" required autoComplete="tel" spellCheck={false}
          placeholder="Ej. 3001234567…" defaultValue={v.celular} className="field" {...a11y("celular")} />
        {err("celular")}
      </label>
      <label className="block">
        <span className="text-sm font-semibold">Correo (opcional)</span>
        <input name="email" type="email" autoComplete="email" spellCheck={false} defaultValue={v.email} className="field" {...a11y("email")} />
        {err("email")}
      </label>
      <label className="block">
        <span className="text-sm font-semibold">Fecha de cumpleaños</span>
        <input name="fecha_nacimiento" type="date" required autoComplete="bday" defaultValue={v.fecha_nacimiento} className="field" {...a11y("fecha_nacimiento")} />
        {err("fecha_nacimiento")}
      </label>

      <div className="space-y-3 md:col-span-2">
        <div>
          <label className="flex cursor-pointer gap-3 text-sm">
            <input name="acepta_datos" type="checkbox" required defaultChecked={v.acepta_datos === "on"} className={check} {...a11y("acepta_datos")} />
            <span>Autorizo el tratamiento de mis datos personales para gestionar mi tarjeta de fidelidad, conforme a la Ley 1581 de 2012.</span>
          </label>
          {err("acepta_datos")}
        </div>
        <label className="flex cursor-pointer gap-3 text-sm">
          <input name="acepta_marketing" type="checkbox" defaultChecked={v.acepta_marketing === "on"} className={check} />
          <span>Quiero recibir ofertas y mi saludo de cumpleaños en mi tarjeta y como avisos en el celular.</span>
        </label>
      </div>

      <div className="md:col-span-2" aria-live="polite">
        {state?.error && <p role="alert" className="mb-4 rounded-2xl bg-tomato/10 p-3 text-sm font-semibold text-tomato">{state.error}</p>}
        <button disabled={pending} className="btn btn-primary">{pending && <Spinner />}{pending ? "Registrando…" : "Crear mi tarjeta"}</button>
      </div>
    </form>
  );
}
