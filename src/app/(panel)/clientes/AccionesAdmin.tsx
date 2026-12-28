"use client";

import { useActionState, useState } from "react";
import Spinner from "@/components/Spinner";
import { eliminarCliente, quitarSellos, type AdminState } from "./actions-admin";

export default function AccionesAdmin({ id, nombre, sellos }: { id: string; nombre: string; sellos: number }) {
  const [quitar, quitarAction, quitando] = useActionState<AdminState, FormData>(quitarSellos, null);
  const [elim, elimAction, eliminando] = useActionState<AdminState, FormData>(eliminarCliente, null);
  const [confirmarQuitar, setConfirmarQuitar] = useState(false);
  const [texto, setTexto] = useState("");

  return (
    <section aria-labelledby="admin" className="space-y-4 rounded-3xl border-2 border-tomato/40 bg-white p-4">
      <h2 id="admin" className="font-display text-lg font-semibold">Acciones de administrador</h2>

      <form action={async (fd) => { await quitarAction(fd); setConfirmarQuitar(false); }} className="space-y-3" noValidate>
        <input type="hidden" name="id" value={id} />
        <p className="font-semibold">Quitar sellos</p>
        {sellos === 0 ? (
          <p className="text-sm text-charcoal/70">La tarjeta no tiene sellos.</p>
        ) : (
          <>
            <p className="text-sm text-charcoal/70">Se quitan los últimos sellos. Queda registrado en el historial.</p>
            <div className="grid gap-3 sm:grid-cols-[6rem_1fr]">
              <label className="block">
                <span className="text-sm font-semibold">Cantidad</span>
                <input name="cantidad" type="number" inputMode="numeric" min={1} max={sellos} defaultValue={1} className="field" />
              </label>
              <label className="block">
                <span className="text-sm font-semibold">Motivo</span>
                <input name="motivo" maxLength={120} autoComplete="off" placeholder="Ej.: Sello puesto por error…" className="field" />
              </label>
            </div>
            {!confirmarQuitar ? (
              <button type="button" onClick={() => setConfirmarQuitar(true)} className="btn btn-secondary !w-auto px-6">Quitar sellos</button>
            ) : (
              <div className="rounded-2xl border-2 border-charcoal p-3">
                <p className="font-semibold">¿Seguro? Los sellos quitados no se pueden devolver, solo volver a sumar.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button disabled={quitando} className="btn btn-primary !w-auto px-6">{quitando && <Spinner />}{quitando ? "Quitando…" : "Sí, quitar"}</button>
                  <button type="button" onClick={() => setConfirmarQuitar(false)} className="btn btn-tertiary !w-auto px-6">Cancelar</button>
                </div>
              </div>
            )}
          </>
        )}
        <div aria-live="polite">
          {quitar?.error && <p role="alert" className="rounded-2xl bg-tomato/10 p-3 text-sm font-semibold text-tomato">{quitar.error}</p>}
          {quitar?.ok && <p role="status" className="rounded-2xl bg-cheese p-3 text-sm font-semibold">{quitar.aviso}</p>}
        </div>
      </form>

      <hr className="border-beige" />

      <form action={elimAction} className="space-y-3" noValidate>
        <input type="hidden" name="id" value={id} />
        <p className="font-semibold text-tomato">Eliminar cliente</p>
        <p className="text-sm text-charcoal/70">
          Borra para siempre a <strong>{nombre}</strong>: sus datos, sellos, canjes e historial. Su tarjeta de Google Wallet deja de funcionar. No se puede deshacer.
        </p>
        <label className="block">
          <span className="text-sm font-semibold">Escribe ELIMINAR para confirmar</span>
          <input name="confirmacion" value={texto} onChange={(e) => setTexto(e.target.value)} autoComplete="off" spellCheck={false} className="field" />
        </label>
        <button disabled={eliminando || texto.trim().toUpperCase() !== "ELIMINAR"} className="btn !w-auto bg-tomato px-6 text-white disabled:opacity-50">
          {eliminando && <Spinner />}{eliminando ? "Eliminando…" : "Eliminar cliente"}
        </button>
        <div aria-live="polite">
          {elim?.error && <p role="alert" className="rounded-2xl bg-tomato/10 p-3 text-sm font-semibold text-tomato">{elim.error}</p>}
        </div>
      </form>
    </section>
  );
}
