import { z } from "zod";

// Manifiesto por tarjeta: al instalarla, el icono abre la tarjeta de ese cliente.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return new Response("No encontrado", { status: 404 });
  const manifest = {
    name: "Club Maye",
    short_name: "Club Maye",
    description: "Tu tarjeta de fidelidad de Maye Pizzas",
    lang: "es-CO",
    id: `/tarjeta/${id}`,
    start_url: `/tarjeta/${id}`,
    scope: `/tarjeta/${id}`,
    display: "standalone",
    background_color: "#fff5e9",
    theme_color: "#d94f3b",
    icons: [
      { src: "/brand/icono-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/brand/icono-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
  return new Response(JSON.stringify(manifest), { headers: { "content-type": "application/manifest+json" } });
}
