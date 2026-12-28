import { ListaClientesSkeleton } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-5xl p-4 md:p-8">
      <h1 className="text-2xl font-bold md:text-3xl">Clientes</h1>
      <ListaClientesSkeleton />
    </div>
  );
}
