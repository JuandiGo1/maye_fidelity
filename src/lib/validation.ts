import { z } from "zod";

// Celular colombiano: 10 dígitos que empiezan por 3 (acepta +57 / espacios / guiones)
export function normalizarCelular(raw: string): string | null {
  const d = raw.replace(/\D/g, "").replace(/^57(?=3\d{9}$)/, "");
  return /^3\d{9}$/.test(d) ? d : null;
}

const campos = {
  nombre: z.string().trim().min(2, "Escribe tu nombre").max(80),
  celular: z.string().transform((v, ctx) => {
    const n = normalizarCelular(v);
    if (!n) ctx.addIssue({ code: "custom", message: "Celular inválido (10 dígitos, empieza por 3)" });
    return n ?? "";
  }),
  email: z.string().trim().email("Correo inválido").or(z.literal("")).optional(),
  fecha_nacimiento: z.string().refine((v) => {
    const d = new Date(v);
    const now = new Date();
    return !isNaN(+d) && d < now && now.getFullYear() - d.getFullYear() < 110;
  }, "Fecha de nacimiento inválida"),
  acepta_marketing: z.string().optional(),
};

export const registroSchema = z.object({
  ...campos,
  acepta_datos: z.literal("on", { error: "Para crear tu tarjeta, acepta el tratamiento de datos personales." }),
});

/** Edición de un cliente desde el panel (el consentimiento de datos ya se dio al registrarse). */
export const clienteSchema = z.object(campos);
