"use client";

import { useSearchParams } from "next/navigation";
import Form from "next/form";
import BotonBuscar from "./BotonBuscar";

export const ORDENES = [
  { valor: "nombre_asc", etiqueta: "Nombre (A → Z)" },
  { valor: "nombre_desc", etiqueta: "Nombre (Z → A)" },
  { valor: "sellos_desc", etiqueta: "Más sellos primero" },
  { valor: "sellos_asc", etiqueta: "Menos sellos primero" },
] as const;

/** Búsqueda y orden: cada cambio de orden se aplica al instante y vuelve a la página 1. */
export default function FiltrosClientes() {
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const o = params.get("o") ?? "nombre_asc";
  return (
    <Form key={`${q}|${o}`} action="/clientes" role="search" className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
      <label className="min-w-0">
        <span className="sr-only">Buscar por nombre, celular o correo</span>
        <input name="q" type="search" defaultValue={q} placeholder="Buscar por nombre, celular o correo…" autoComplete="off" spellCheck={false} className="field mt-0" />
      </label>
      <label className="block">
        <span className="sr-only">Ordenar por</span>
        <select name="o" defaultValue={o} onChange={(e) => e.currentTarget.form?.requestSubmit()} className="field mt-0 sm:w-auto">
          {ORDENES.map((x) => <option key={x.valor} value={x.valor}>{x.etiqueta}</option>)}
        </select>
      </label>
      <BotonBuscar />
    </Form>
  );
}
