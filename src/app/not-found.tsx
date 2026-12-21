import Link from "next/link";
import { Art } from "@/components/Brand";

export default function NotFound() {
  return (
    <main id="contenido" className="mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center gap-4 p-6 text-center">
      <Art name="pizza" className="h-24 w-auto" />
      <h1 className="text-2xl font-bold">No encontramos esta página</h1>
      <p className="text-charcoal/75">Revisa el enlace o vuelve al inicio para registrar tu tarjeta.</p>
      <Link href="/" className="btn btn-primary !w-auto px-8">Ir al inicio</Link>
    </main>
  );
}
