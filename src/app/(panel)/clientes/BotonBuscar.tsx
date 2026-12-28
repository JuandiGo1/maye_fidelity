"use client";

import { useFormStatus } from "react-dom";
import Spinner from "@/components/Spinner";

export default function BotonBuscar() {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className="btn btn-secondary !w-auto px-6">
      {pending && <Spinner />}
      {pending ? "Buscando…" : "Buscar"}
    </button>
  );
}
