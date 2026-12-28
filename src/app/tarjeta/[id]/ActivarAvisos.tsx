"use client";

import { useEffect, useState } from "react";
import Spinner from "@/components/Spinner";
import { guardarSuscripcion, quitarSuscripcion } from "./actions";

type Estado = "cargando" | "no-soportado" | "instalar" | "bloqueado" | "inactivo" | "activo";

const aBytes = (b64: string) => {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

export default function ActivarAvisos({ id, clavePublica }: { id: string; clavePublica: string }) {
  const [estado, setEstado] = useState<Estado>("cargando");
  const [trabajando, setTrabajando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent);
      const instalada = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
      if (iphone && !instalada) return setEstado("instalar");
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return setEstado("no-soportado");
      if (Notification.permission === "denied") return setEstado("bloqueado");
      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      const sub = await reg?.pushManager.getSubscription();
      setEstado(sub && Notification.permission === "granted" ? "activo" : "inactivo");
    })();
  }, []);

  async function activar() {
    setTrabajando(true);
    setError("");
    try {
      const permiso = await Notification.requestPermission();
      if (permiso !== "granted") return setEstado(permiso === "denied" ? "bloqueado" : "inactivo");
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: aBytes(clavePublica) }));
      const j = sub.toJSON();
      const r = await guardarSuscripcion({ id, endpoint: sub.endpoint, p256dh: j.keys?.p256dh ?? "", auth: j.keys?.auth ?? "" });
      if (!r.ok) { await sub.unsubscribe(); setError(r.error); return; }
      setEstado("activo");
    } catch {
      setError("No pudimos activar los avisos en este dispositivo.");
    } finally {
      setTrabajando(false);
    }
  }

  async function desactivar() {
    setTrabajando(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) { await quitarSuscripcion({ id, endpoint: sub.endpoint }); await sub.unsubscribe(); }
      setEstado("inactivo");
    } finally {
      setTrabajando(false);
    }
  }

  if (estado === "cargando" || estado === "no-soportado") return null;

  return (
    <section aria-labelledby="avisos" className="rounded-3xl border border-beige bg-white p-4">
      <h2 id="avisos" className="font-display text-lg font-semibold">Avisos de ofertas</h2>
      {estado === "instalar" && (
        <p className="mt-1 text-sm text-charcoal/75">En iPhone, primero agrega esta tarjeta a la pantalla de inicio y ábrela desde ahí para poder activar los avisos.</p>
      )}
      {estado === "bloqueado" && (
        <p className="mt-1 text-sm text-charcoal/75">Los avisos están bloqueados en este dispositivo. Actívalos desde los ajustes del navegador o de la app.</p>
      )}
      {estado === "inactivo" && (
        <>
          <p className="mt-1 text-sm text-charcoal/75">Recibe nuestras ofertas y promociones como notificación en este celular.</p>
          <button type="button" onClick={activar} disabled={trabajando} className="btn btn-primary mt-3">{trabajando && <Spinner />}{trabajando ? "Activando…" : "Activar avisos de ofertas"}</button>
        </>
      )}
      {estado === "activo" && (
        <>
          <p role="status" className="mt-1 text-sm font-semibold">Avisos activados en este dispositivo.</p>
          <button type="button" onClick={desactivar} disabled={trabajando} className="btn btn-tertiary mt-3">{trabajando && <Spinner />}{trabajando ? "Desactivando…" : "Desactivar avisos"}</button>
        </>
      )}
      {error && <p role="alert" className="mt-2 text-sm font-semibold text-tomato">{error}</p>}
    </section>
  );
}
