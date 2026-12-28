import type { Metadata, Viewport } from "next";
import { Fredoka, Nunito_Sans } from "next/font/google";
import "./globals.css";

const fredoka = Fredoka({ variable: "--font-fredoka", subsets: ["latin"] });
const nunito = Nunito_Sans({ variable: "--font-nunito", subsets: ["latin"] });

const url = process.env.NEXT_PUBLIC_APP_URL || "https://maye-fidelity.vercel.app";
const descripcion = "Tarjeta de fidelidad digital de Maye Pizzas. Junta sellos y reclama productos gratis.";

export const metadata: Metadata = {
  metadataBase: new URL(url),
  title: { default: "Club Maye · Maye Pizzas", template: "%s · Club Maye" },
  description: descripcion,
  applicationName: "Club Maye",
  openGraph: {
    type: "website",
    locale: "es_CO",
    siteName: "Club Maye · Maye Pizzas",
    title: "Haz parte del Club Maye",
    description: descripcion,
    url: "/",
  },
  twitter: { card: "summary_large_image", title: "Haz parte del Club Maye", description: descripcion },
};

export const viewport: Viewport = { themeColor: "#d94f3b" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${fredoka.variable} ${nunito.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-full focus:bg-charcoal focus:px-4 focus:py-2 focus:text-white">
          Saltar al contenido
        </a>
        {children}
      </body>
    </html>
  );
}
