import { Art } from "./Brand";

// 10 sellos en 2 filas de 5. Cada sello es una porción de pizza.
// Los hitos (5 = regalo, 10 = corona) ocupan su lugar en la fila, solo cambian de aspecto.
export default function CardStamps({ sellos }: { sellos: number }) {
  return (
    <ol className="grid grid-cols-5 gap-x-2.5 gap-y-3" aria-label={`${sellos} de 10 sellos`}>
      {Array.from({ length: 10 }, (_, k) => {
        const n = k + 1;
        const lograda = n <= sellos;
        const hito = n === 5 || n === 10;
        const estado = hito
          ? n === 5 ? "Primera recompensa" : "Recompensa final"
          : lograda ? "Sello logrado" : "Sello pendiente";

        return (
          <li key={n} className="relative min-w-0" aria-label={`${n}: ${estado}`}>
            {hito ? (
              <div className="relative aspect-square rounded-full border-2 border-charcoal bg-cheese">
                <Art name={n === 5 ? "regalo" : "corona"} className="absolute inset-[18%] h-[64%] w-[64%] object-contain" />
              </div>
            ) : lograda ? (
              <div className="relative aspect-square rounded-full border-2 border-orange/60 bg-white">
                <Art name="pizza" className="absolute inset-[16%] h-[68%] w-[68%] object-contain" />
              </div>
            ) : (
              <div className="flex aspect-square items-center justify-center rounded-full border-2 border-dashed border-charcoal/25 bg-beige/60 font-display text-lg font-medium text-charcoal/70">
                {n}
              </div>
            )}
            {hito && (
              <span
                aria-hidden="true"
                className={`absolute -right-1 -top-1 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-charcoal px-1 font-display text-xs font-bold ${lograda ? "bg-charcoal text-cheese" : "bg-white text-charcoal"}`}
              >
                {lograda ? "✓" : n}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
