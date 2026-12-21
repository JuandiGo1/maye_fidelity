import type { Evento } from "@/lib/clientes";

const fechaHora = new Intl.DateTimeFormat("es-CO", {
  timeZone: "America/Bogota", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit",
});

export default function Historial({ eventos }: { eventos: Evento[] }) {
  return (
    <section aria-labelledby="historial" className="rounded-3xl border border-beige bg-white p-4">
      <h3 id="historial" className="font-display text-lg font-semibold">Historial</h3>
      {eventos.length === 0 ? (
        <p className="mt-2 text-sm text-charcoal/70">Aún no hay movimientos.</p>
      ) : (
        <ol className="mt-3 divide-y divide-beige">
          {eventos.map((e) => (
            <li key={e.id} className="py-2.5">
              <p className="font-semibold leading-snug">{e.texto}</p>
              <p className="text-sm text-charcoal/70">
                {e.por} · <time dateTime={e.fecha} className="tabular-nums">{fechaHora.format(new Date(e.fecha))}</time>
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
