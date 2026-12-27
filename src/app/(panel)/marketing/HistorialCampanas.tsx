const fechaHora = new Intl.DateTimeFormat("es-CO", { timeZone: "America/Bogota", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

type Campana = {
  id: string; created_at: string; titulo: string; mensaje: string; audiencia: "todos" | "cumpleanos_hoy"; notificar: boolean; vence_at: string | null; canal_wallet: boolean; canal_web: boolean; web_enviados: number; web_fallidos: number;
  destinatarios: number; enviados: number; sin_tarjeta: number; fallidos: number;
  staff_users: { nombre: string } | { nombre: string }[] | null;
};

const fecha = new Intl.DateTimeFormat("es-CO", { timeZone: "America/Bogota", day: "numeric", month: "short" });

export default function HistorialCampanas({ campanas, ahora }: { campanas: Campana[]; ahora: number }) {
  if (campanas.length === 0) return <p className="mt-2 text-charcoal/70">Todavía no has enviado mensajes.</p>;
  return (
    <ul className="mt-3 overflow-hidden rounded-3xl border border-beige bg-white">
      {campanas.map((c) => {
        const por = Array.isArray(c.staff_users) ? c.staff_users[0]?.nombre : c.staff_users?.nombre;
        return (
          <li key={c.id} className="border-b border-beige px-4 py-3 last:border-b-0">
            <p className="break-words font-display text-lg font-semibold">{c.titulo}</p>
            <p className="mt-0.5 line-clamp-2 break-words text-sm text-charcoal/80">{c.mensaje}</p>
            <p className="mt-1 text-sm text-charcoal/70">
              <time dateTime={c.created_at}>{fechaHora.format(new Date(c.created_at))}</time>
              {por ? ` · ${por}` : ""} · {c.audiencia === "todos" ? "Todos" : "Cumpleañeros"}{c.canal_wallet && ` · Wallet ${c.notificar ? "con" : "sin"} notificación`}{c.canal_web && " · Avisos web"}
              {c.vence_at && <> · {new Date(c.vence_at).getTime() < ahora ? "Venció" : "Vence"} el <time dateTime={c.vence_at}>{fecha.format(new Date(c.vence_at))}</time></>}
            </p>
            {c.canal_wallet && (
              <p className="text-sm tabular-nums">
                Wallet: <strong>{c.enviados}</strong> de {c.destinatarios} enviados
                {c.sin_tarjeta > 0 && ` · ${c.sin_tarjeta} sin tarjeta guardada`}
                {c.fallidos > 0 && <span className="text-tomato"> · {c.fallidos} con error</span>}
              </p>
            )}
            {c.canal_web && (
              <p className="text-sm tabular-nums">
                Avisos web: <strong>{c.web_enviados}</strong> {c.web_enviados === 1 ? "dispositivo" : "dispositivos"}
                {c.web_fallidos > 0 && <span className="text-tomato"> · {c.web_fallidos} con error</span>}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
