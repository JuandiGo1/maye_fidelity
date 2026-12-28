"use client";

import Link, { useLinkStatus } from "next/link";
import Spinner from "./Spinner";

function Indicador() {
  const { pending } = useLinkStatus();
  return pending ? <Spinner /> : null;
}

/** Enlace que muestra un indicador mientras la página destino carga. */
export default function LinkCargando({ href, className, children, ...rest }: Omit<React.ComponentProps<typeof Link>, "href"> & { href: string }) {
  return (
    <Link href={href} className={className} {...rest}>
      <Indicador />
      {children}
    </Link>
  );
}
