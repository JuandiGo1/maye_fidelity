"use client";

import { Suspense, useActionState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Spinner from "@/components/Spinner";
import { login } from "./actions";

function Form() {
  const next = useSearchParams().get("next") ?? "/caja";
  const [error, action, pending] = useActionState(login, null);
  return (
    <main id="contenido" className="grid min-h-dvh place-items-center p-4">
      <form action={action} className="w-full max-w-sm space-y-4 p-2 sm:rounded-[2rem] sm:border sm:border-beige sm:bg-white sm:p-8 sm:shadow-[0_10px_30px_rgba(23,19,19,0.08)]">
        <Image src="/brand/logo-circle.png" alt="Maye Pizzas" width={120} height={120} priority className="mx-auto" translate="no" />
        <h1 className="text-center text-2xl font-bold">Ingreso de personal</h1>
        <input type="hidden" name="next" value={next} />
        <label className="block text-sm font-semibold">Correo
          <input name="email" type="email" required autoComplete="username" spellCheck={false} className="field" />
        </label>
        <label className="block text-sm font-semibold">Contraseña
          <input name="password" type="password" required autoComplete="current-password" className="field" />
        </label>
        <div aria-live="polite">
          {error && <p role="alert" className="mb-4 rounded-2xl bg-tomato/10 p-3 text-sm font-semibold text-tomato">{error}</p>}
          <button disabled={pending} className="btn btn-primary">{pending && <Spinner />}{pending ? "Entrando…" : "Entrar"}</button>
        </div>
      </form>
    </main>
  );
}

export default function Login() {
  return <Suspense><Form /></Suspense>;
}
