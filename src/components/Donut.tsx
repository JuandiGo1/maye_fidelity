// Gráfico de dona sencillo (SVG): porcentaje de `valor` sobre `total`.
export default function Donut({ valor, total, etiqueta, color }: { valor: number; total: number; etiqueta: string; color: string }) {
  const pct = total > 0 ? Math.round((valor / total) * 100) : 0;
  const r = 40, c = 2 * Math.PI * r;
  return (
    <figure className="flex flex-col items-center text-center">
      <div className="relative size-28" role="img" aria-label={`${etiqueta}: ${valor} de ${total} (${pct}%)`}>
        <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
          <circle cx="50" cy="50" r={r} fill="none" stroke="var(--beige)" strokeWidth="12" />
          <circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="12" strokeLinecap="round" strokeDasharray={`${(pct / 100) * c} ${c}`} />
        </svg>
        <span aria-hidden="true" className="absolute inset-0 grid place-items-center font-display text-2xl font-bold tabular-nums">{pct}%</span>
      </div>
      <figcaption className="mt-2">
        <span className="block font-display text-lg font-semibold">{etiqueta}</span>
        <span className="text-sm tabular-nums text-charcoal/70">{valor} de {total}</span>
      </figcaption>
    </figure>
  );
}
