"use client";

import { Suspense, useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { login } from "./actions";

function Form() {
  const next = useSearchParams().get("next") ?? "/caja";
  const [error, action, pending] = useActionState(login, null);
  const input = "mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2";
  return (
    <form action={action} className="mx-auto max-w-sm space-y-4 p-6">
      <h1 className="text-2xl font-bold">Ingreso de personal</h1>
      <input type="hidden" name="next" value={next} />
      <label className="block text-sm font-medium">Correo
        <input name="email" type="email" required autoComplete="username" className={input} />
      </label>
      <label className="block text-sm font-medium">Contraseña
        <input name="password" type="password" required autoComplete="current-password" className={input} />
      </label>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button disabled={pending} className="w-full rounded-lg bg-red-600 py-3 font-semibold text-white disabled:opacity-60">Entrar</button>
    </form>
  );
}

export default function Login() {
  return <Suspense><Form /></Suspense>;
}
