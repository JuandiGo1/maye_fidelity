"use client";

import { useActionState, useState } from "react";
import Spinner from "@/components/Spinner";
import { enviarCampana, type EnvioState } from "./actions";

type Props = {
  conteos: { todos: number; cumpleanos_hoy: number };
  web: { disponible: boolean; todos: number; cumpleanos_hoy: number };
};

export default function EnviarMensaje({ conteos, web }: Props) {
  const [state, action, pending] = useActionState<EnvioState, FormData>(enviarCampana, null);
  const [titulo, setTitulo] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [audiencia, setAudiencia] = useState<"todos" | "cumpleanos_hoy">("todos");
  const [vigencia, setVigencia] = useState("7");
  const [notificar, setNotificar] = useState(true);
  const [canalWallet, setCanalWallet] = useState(true);
  const [canalWeb, setCanalWeb] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const fe = state?.fieldErrors ?? {};
  const cantidad = conteos[audiencia];
  const alcanceWeb = web[audiencia];
  const listo = titulo.trim() !== "" && mensaje.trim() !== "" && cantidad > 0 && (canalWallet || (canalWeb && alcanceWeb > 0));
  const a11y = (k: string) => ({ "aria-invalid": fe[k] ? true : undefined, "aria-describedby": fe[k] ? `${k}-error` : undefined });
  const err = (k: string) => (fe[k] ? <p id={`${k}-error`} className="mt-1 text-sm font-semibold text-tomato">{fe[k]}</p> : null);

  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <form
        action={async (fd) => {
          await action(fd);
          setConfirmar(false);
        }}
        noValidate
        className="grid gap-4 rounded-3xl border border-beige bg-white p-4"
      >
        <label className="block">
          <span className="text-sm font-semibold">Título</span>
          <input name="titulo" value={titulo} onChange={(e) => { setTitulo(e.target.value); setConfirmar(false); }} maxLength={40} autoComplete="off" placeholder="Ej.: Martes de pizza…" className="field" {...a11y("titulo")} />
          <span className="mt-1 block text-right text-xs tabular-nums text-charcoal/60">{titulo.length}/40</span>
          {err("titulo")}
        </label>
        <label className="block">
          <span className="text-sm font-semibold">Mensaje</span>
          <textarea name="mensaje" value={mensaje} onChange={(e) => { setMensaje(e.target.value); setConfirmar(false); }} maxLength={250} rows={4} autoComplete="off" placeholder="Ej.: Este martes, pizza personal 2x1 mostrando tu tarjeta…" className="field" {...a11y("mensaje")} />
          <span className="mt-1 block text-right text-xs tabular-nums text-charcoal/60">{mensaje.length}/250</span>
          {err("mensaje")}
        </label>

        <fieldset>
          <legend className="text-sm font-semibold">¿Por dónde?</legend>
          <div className="mt-2 space-y-2">
            <label className="flex cursor-pointer gap-3 text-sm">
              <input name="canal_wallet" type="checkbox" checked={canalWallet} onChange={(e) => { setCanalWallet(e.target.checked); setConfirmar(false); }} className="mt-0.5 size-5 shrink-0 accent-tomato" />
              <span><strong>Tarjeta de Google Wallet.</strong> El mensaje queda en la tarjeta (solo Android).</span>
            </label>
            <label className={`flex gap-3 text-sm ${web.disponible ? "cursor-pointer" : "opacity-60"}`}>
              <input name="canal_web" type="checkbox" disabled={!web.disponible} checked={canalWeb} onChange={(e) => { setCanalWeb(e.target.checked); setConfirmar(false); }} className="mt-0.5 size-5 shrink-0 accent-tomato" />
              <span>
                <strong>Avisos web.</strong> Notificación en el celular de quienes activaron los avisos en su tarjeta (Android y iPhone).
                {web.disponible ? <span className="block tabular-nums text-charcoal/70">{alcanceWeb} {alcanceWeb === 1 ? "cliente los tiene" : "clientes los tienen"} activados</span> : <span className="block">No configurado.</span>}
              </span>
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-semibold">¿A quién?</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {([["todos", "Todos con permiso de ofertas"], ["cumpleanos_hoy", "Cumpleañeros de hoy"]] as const).map(([valor, etiqueta]) => (
              <label key={valor} className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-3 ${audiencia === valor ? "border-tomato bg-tomato/5" : "border-beige"}`}>
                <input type="radio" name="audiencia" value={valor} checked={audiencia === valor} onChange={() => { setAudiencia(valor); setConfirmar(false); }} className="size-5 accent-tomato" />
                <span className="text-sm"><span className="block font-semibold">{etiqueta}</span><span className="tabular-nums text-charcoal/70">{conteos[valor]} {conteos[valor] === 1 ? "cliente" : "clientes"}</span></span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="block sm:max-w-xs">
          <span className="text-sm font-semibold">Vigencia</span>
          <select name="vigencia" value={vigencia} onChange={(e) => { setVigencia(e.target.value); setConfirmar(false); }} className="field">
            <option value="1">1 día</option>
            <option value="3">3 días</option>
            <option value="7">7 días</option>
            <option value="15">15 días</option>
            <option value="30">30 días</option>
            <option value="0">Sin vencimiento</option>
          </select>
          <span className="mt-1 block text-xs text-charcoal/70">{vigencia === "0" ? "El mensaje se queda en la tarjeta hasta que lo quites." : "Pasado ese tiempo, el mensaje desaparece solo de la tarjeta."}</span>
        </label>

        <label className={`flex cursor-pointer gap-3 text-sm ${canalWallet ? "" : "hidden"}`}>
          <input name="notificar" type="checkbox" checked={notificar} onChange={(e) => setNotificar(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-tomato" />
          <span><strong>Con notificación en Wallet.</strong> Si lo desmarcas, el mensaje solo aparece al abrir la tarjeta. Google permite máximo 3 notificaciones por tarjeta cada 24 horas.</span>
        </label>

        <div className="space-y-3" aria-live="polite">
          {state?.error && <p role="alert" className="rounded-2xl bg-tomato/10 p-3 text-sm font-semibold text-tomato">{state.error}</p>}
          {state?.ok && <p role="status" className="rounded-2xl bg-cheese p-3 text-sm font-semibold">{state.aviso}</p>}
          {!confirmar ? (
            <button type="button" disabled={!listo} onClick={() => setConfirmar(true)} className="btn btn-primary">Revisar envío</button>
          ) : (
            <div className="rounded-2xl border-2 border-charcoal p-3">
              <p className="font-semibold">
                Se enviará {canalWallet ? `a ${cantidad} ${cantidad === 1 ? "tarjeta" : "tarjetas"} de Wallet${notificar ? " con notificación" : " sin notificación"}` : ""}{canalWallet && canalWeb ? " y " : ""}{canalWeb ? `por avisos web a ${alcanceWeb} ${alcanceWeb === 1 ? "cliente" : "clientes"}` : ""}. No se puede deshacer.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button disabled={pending} className="btn btn-primary !w-auto px-6">{pending && <Spinner />}{pending ? "Enviando…" : "Confirmar y enviar"}</button>
                <button type="button" disabled={pending} onClick={() => setConfirmar(false)} className="btn btn-tertiary !w-auto px-6">Cancelar</button>
              </div>
            </div>
          )}
        </div>
      </form>

      <aside aria-label="Vista previa" className="self-start rounded-3xl border border-beige bg-cream p-4">
        <h2 className="font-display text-lg font-semibold">Así lo verá el cliente</h2>
        <div className="mt-3 rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-charcoal/60">Club Maye</p>
          <p className="mt-1 break-words font-display text-lg font-semibold">{titulo || "Título del mensaje"}</p>
          <p className="mt-1 whitespace-pre-line break-words text-sm text-charcoal/80">{mensaje || "Aquí va el texto de tu oferta."}</p>
        </div>
      </aside>
    </div>
  );
}
