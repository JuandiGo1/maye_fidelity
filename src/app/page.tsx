import Image from "next/image";
import RegistroForm from "./RegistroForm";

export default function Home() {
  return (
    <main className="mx-auto max-w-md p-6">
      <Image src="/brand/logo-circle.png" alt="Maye Pizzas" width={140} height={140} className="mx-auto" priority />
      <h1 className="mt-2 text-center text-2xl font-bold">Tarjeta de fidelidad</h1>
      <p className="mb-6 mt-1 text-center text-neutral-600">
        Junta 10 sellos y reclama productos gratis. Sin descargar apps.
      </p>
      <RegistroForm />
    </main>
  );
}
