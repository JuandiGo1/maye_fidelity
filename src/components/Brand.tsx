import Image from "next/image";

// Ilustraciones de Maye Pizzas (stickers con contorno negro). Tamaños reales en public/brand.
const ART = {
  chef: { src: "/brand/chef.png", w: 408, h: 560 },
  pizza: { src: "/brand/pizza.png", w: 244, h: 256 },
  regalo: { src: "/brand/regalo.png", w: 245, h: 256 },
  corona: { src: "/brand/corona.png", w: 315, h: 256 },
  estrella: { src: "/brand/estrella.png", w: 135, h: 128 },
} as const;

/** Ilustración decorativa (alt vacío) salvo que se pase `alt`. */
export function Art({ name, className = "", alt = "" }: { name: keyof typeof ART; className?: string; alt?: string }) {
  const a = ART[name];
  return <Image src={a.src} alt={alt} width={a.w} height={a.h} className={className} />;
}

/**
 * Cabecera de marca: logo + Club Maye sobre rojo, chef asomando sobre la ola.
 * El rojo ocupa todo el ancho; el contenido se limita a max-w-md (móvil) / max-w-4xl (≥md).
 */
export function ClubHeader({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="relative bg-tomato">
        <div className="relative mx-auto max-w-md px-5 pb-12 pt-5 md:max-w-4xl md:px-10 md:pb-16 md:pt-8">
          <Image src="/brand/logo-circle.png" alt="Maye Pizzas" width={132} height={132} priority className="-ml-2 h-auto w-[132px] md:w-40" translate="no" />
          <span translate="no" className="mt-1 inline-flex items-center gap-1.5 rounded-full border-2 border-charcoal bg-cheese py-0.5 pl-2 pr-3 font-display text-sm font-semibold md:text-base">
            <Art name="estrella" className="h-4 w-auto" /> Club Maye
          </span>
          <Image
            src="/brand/chef.png"
            alt=""
            width={408}
            height={560}
            priority
            className="absolute -bottom-9 right-4 z-10 h-40 w-auto drop-shadow-[0_4px_6px_rgba(23,19,19,0.15)] md:-bottom-14 md:right-10 md:h-60"
          />
        </div>
        <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="absolute inset-x-0 bottom-[-1px] h-8 w-full md:h-12" aria-hidden="true">
          <path d="M0 40 V20 Q100 -6 200 20 T400 20 V40 Z" fill="#fff5e9" />
        </svg>
      </header>
      <div className="mx-auto max-w-md px-5 pr-28 pt-3 md:max-w-4xl md:px-10 md:pr-64 md:pt-4">{children}</div>
    </>
  );
}
