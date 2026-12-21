import { ClubHeader, Art } from "@/components/Brand";
import RegistroForm from "./RegistroForm";

export default function Home() {
  return (
    <main id="contenido" className="pb-10">
      <ClubHeader>
        <h1 className="text-[1.75rem] font-bold leading-tight md:text-4xl">Únete al Club</h1>
        <p className="mt-0.5 text-charcoal/75 md:text-lg">Tu tarjeta de sellos, sin apps.</p>
      </ClubHeader>

      <div className="mx-auto grid max-w-md gap-6 px-5 pt-7 md:max-w-4xl md:grid-cols-[2fr_3fr] md:items-start md:gap-12 md:px-10 md:pt-10">
        <ul className="flex gap-3 text-sm md:flex-col md:text-base">
          <li className="flex flex-1 items-center gap-3 rounded-2xl border border-beige bg-white p-2.5 md:p-4">
            <Art name="regalo" className="h-8 w-auto md:h-12" />
            <span><b className="font-display">5 sellos</b><br />un regalo</span>
          </li>
          <li className="flex flex-1 items-center gap-3 rounded-2xl border border-beige bg-white p-2.5 md:p-4">
            <Art name="corona" className="h-8 w-auto md:h-12" />
            <span><b className="font-display">10 sellos</b><br />premio a elegir</span>
          </li>
        </ul>
        <RegistroForm />
      </div>
    </main>
  );
}
