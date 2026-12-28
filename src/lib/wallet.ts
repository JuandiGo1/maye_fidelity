// Google Wallet (Loyalty Cards). Solo servidor: usa la clave privada del service account.
import { SignJWT, importPKCS8 } from "jose";
import { supabaseAdmin } from "./supabase/admin";

const API = "https://walletobjects.googleapis.com/walletobjects/v1";
const SCOPE = "https://www.googleapis.com/auth/wallet_object.issuer";

function cfg() {
  const issuer = process.env.GOOGLE_WALLET_ISSUER_ID;
  const email = process.env.GOOGLE_WALLET_SA_EMAIL;
  const key = (process.env.GOOGLE_WALLET_SA_PRIVATE_KEY ?? "").replace(/^"|"$/g, "").replace(/\\n/g, "\n");
  const suffix = process.env.GOOGLE_WALLET_CLASS_SUFFIX || "loyalty_stamps";
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!issuer || !email || !key.includes("PRIVATE KEY") || !base) throw new Error("Faltan variables de Google Wallet en .env.local");
  return { issuer, email, key, classId: `${issuer}.${suffix}`, assets: `${base}/storage/v1/object/public/wallet` };
}

export const walletConfigurado = () => {
  try { cfg(); return true; } catch { return false; }
};

let cache: { token: string; exp: number } | null = null;
async function accessToken() {
  if (cache && cache.exp > Date.now() + 60_000) return cache.token;
  const { email, key } = cfg();
  const now = Math.floor(Date.now() / 1000);
  const assertion = await new SignJWT({ scope: SCOPE })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuer(email).setAudience("https://oauth2.googleapis.com/token")
    .setIssuedAt(now).setExpirationTime(now + 3600)
    .sign(await importPKCS8(key, "RS256"));
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`Token de Google: ${j.error_description ?? j.error}`);
  cache = { token: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return cache.token;
}

async function call(method: string, path: string, body?: unknown) {
  const r = await fetch(`${API}/${path}`, {
    method,
    headers: { authorization: `Bearer ${await accessToken()}`, "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await r.json().catch(() => ({}));
  return { status: r.status, ok: r.ok, json };
}

const img = (uri: string, descripcion: string) => ({
  sourceUri: { uri },
  contentDescription: { defaultValue: { language: "es-CO", value: descripcion } },
});

/** Clase = el "molde" de la tarjeta (diseño común a todos los clientes). Idempotente. */
export async function asegurarClase() {
  const { classId, assets } = cfg();
  const clase = {
    id: classId,
    issuerName: "Maye Pizzas",
    programName: "Club Maye",
    programLogo: img(`${assets}/logo.png`, "Logo de Maye Pizzas"),
    hexBackgroundColor: "#D94F3B",
    heroImage: img(`${assets}/hero-0.png`, "Tarjeta de 10 sellos"),
    countryCode: "CO",
    // Google puede avisar al cliente cuando pasa cerca del restaurante (si dio permiso de ubicación)
    locations: [{ latitude: Number(process.env.WALLET_LOCAL_LAT || 10.564380854474535), longitude: Number(process.env.WALLET_LOCAL_LNG || -73.01651106683877) }],
    reviewStatus: "UNDER_REVIEW",
    multipleDevicesAndHoldersAllowedStatus: "ONE_USER_ALL_DEVICES",
    textModulesData: [
      { id: "recompensas", header: "Recompensas", body: "5 sellos: perro caliente sencillo. 10 sellos: pizza personal, salchipapa personal, hamburguesa o perro a tu elección." },
    ],
  };
  const existe = await call("GET", `loyaltyClass/${classId}`);
  const r = existe.ok ? await call("PATCH", `loyaltyClass/${classId}`, clase) : await call("POST", "loyaltyClass", clase);
  if (!r.ok) throw new Error(`Clase: ${r.status} ${JSON.stringify(r.json.error ?? r.json)}`);
  return { accion: existe.ok ? "actualizada" : "creada", id: classId };
}

type Estado = { id: string; nombre: string; sellos: number; premio5Canjeado: boolean };

async function estado(customerId: string): Promise<Estado | null> {
  const sb = supabaseAdmin();
  const { data: card } = await sb.from("cards").select("id, ciclo, sellos, customers(nombre)").eq("customer_id", customerId).maybeSingle();
  if (!card) return null;
  const { data: canjes } = await sb.from("redemptions").select("reward_tiers(sellos_requeridos)").eq("card_id", card.id).eq("ciclo", card.ciclo);
  const premio5Canjeado = (canjes ?? []).some((c) => (c.reward_tiers as unknown as { sellos_requeridos: number } | null)?.sellos_requeridos === 5);
  return { id: customerId, nombre: (card.customers as unknown as { nombre: string }).nombre, sellos: card.sellos, premio5Canjeado };
}

function proxima(e: Estado) {
  if (e.sellos >= 10) return "¡Premio final listo! Reclámalo en caja.";
  if (e.sellos >= 5 && !e.premio5Canjeado) return "¡Tu regalo está listo! Reclámalo en caja.";
  if (e.sellos < 5) return `Te faltan ${5 - e.sellos} ${5 - e.sellos === 1 ? "sello" : "sellos"} para tu regalo.`;
  return `Te faltan ${10 - e.sellos} ${10 - e.sellos === 1 ? "sello" : "sellos"} para el premio final.`;
}

const codigoDe = (id: string) => `MAYE-${id.slice(0, 8).toUpperCase()}`;

/** Parte del objeto que cambia con cada sello. */
function cambiante(e: Estado) {
  const { assets } = cfg();
  return {
    accountName: e.nombre,
    loyaltyPoints: { label: "Sellos", balance: { string: `${e.sellos} de 10` } },
    heroImage: img(`${assets}/hero-${e.sellos}.png`, `${e.sellos} de 10 sellos`),
    textModulesData: [{ id: "proxima", header: "Próxima recompensa", body: proxima(e) }],
  };
}

/** Objeto = la tarjeta de un cliente. Se crea si no existe; si existe se actualiza. */
export async function asegurarObjeto(customerId: string) {
  const { issuer, classId } = cfg();
  const e = await estado(customerId);
  if (!e) throw new Error("Cliente no encontrado");
  const id = `${issuer}.${customerId}`;
  const completo = {
    id, classId, state: "ACTIVE",
    accountId: codigoDe(customerId),
    barcode: { type: "QR_CODE", value: customerId, alternateText: codigoDe(customerId) },
    ...cambiante(e),
  };
  const r = await call("POST", "loyaltyObject", completo);
  if (r.status === 409) {
    const u = await call("PATCH", `loyaltyObject/${id}`, cambiante(e));
    if (!u.ok) throw new Error(`Objeto: ${u.status} ${JSON.stringify(u.json.error ?? u.json)}`);
  } else if (!r.ok) throw new Error(`Objeto: ${r.status} ${JSON.stringify(r.json.error ?? r.json)}`);
  return id;
}

/** Enlace "Agregar a Google Wallet" (JWT firmado que referencia un objeto ya creado). */
export async function enlaceGuardar(customerId: string) {
  const { email, key, classId } = cfg();
  const id = await asegurarObjeto(customerId);
  const jwt = await new SignJWT({
    typ: "savetowallet",
    origins: [process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"],
    payload: { loyaltyObjects: [{ id, classId }] },
  })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuer(email).setAudience("google").setIssuedAt()
    .sign(await importPKCS8(key, "RS256"));
  return `https://pay.google.com/gp/v/save/${jwt}`;
}

/** Refleja los sellos actuales en la tarjeta del cliente. Si aún no la guardó, no hace nada. */
export async function sincronizarTarjeta(customerId: string) {
  try {
    const { issuer } = cfg();
    const e = await estado(customerId);
    if (!e) return;
    const r = await call("PATCH", `loyaltyObject/${issuer}.${customerId}`, cambiante(e));
    if (!r.ok && r.status !== 404) console.error("Wallet PATCH:", r.status, JSON.stringify(r.json.error ?? r.json));
  } catch (err) {
    console.error("Wallet sync:", err instanceof Error ? err.message : err);
  }
}

/**
 * Agrega un mensaje a la tarjeta del cliente (queda en el reverso) y, si `notificar`, envía
 * notificación push. Google limita a 3 notificaciones por tarjeta cada 24 horas.
 */
export async function enviarMensaje(
  customerId: string,
  m: { id: string; titulo: string; texto: string; notificar: boolean; venceEn?: Date | null },
): Promise<"ok" | "sin_tarjeta" | "error"> {
  try {
    const { issuer } = cfg();
    const r = await call("POST", `loyaltyObject/${issuer}.${customerId}/addMessage`, {
      message: {
        id: m.id, header: m.titulo, body: m.texto, messageType: m.notificar ? "TEXT_AND_NOTIFY" : "TEXT",
        // Con fecha de vencimiento el mensaje desaparece solo de la tarjeta
        ...(m.venceEn ? { displayInterval: { end: { date: m.venceEn.toISOString() } } } : {}),
      },
    });
    if (r.ok) return "ok";
    if (r.status === 404) return "sin_tarjeta";
    console.error("Wallet addMessage:", r.status, JSON.stringify(r.json.error ?? r.json));
    return "error";
  } catch (err) {
    console.error("Wallet addMessage:", err instanceof Error ? err.message : err);
    return "error";
  }
}

/** Estado de revisión de la clase en Google (APPROVED, UNDER_REVIEW, REJECTED, DRAFT). */
export async function estadoClase() {
  const { classId } = cfg();
  const r = await call("GET", `loyaltyClass/${classId}`);
  if (!r.ok) throw new Error(`Clase: ${r.status} ${JSON.stringify(r.json.error ?? r.json)}`);
  return String(r.json.reviewStatus);
}

/** La tarjeta de un cliente eliminado deja de ser válida en Wallet (Google no permite borrar objetos). */
export async function desactivarTarjeta(customerId: string) {
  try {
    const { issuer } = cfg();
    const r = await call("PATCH", `loyaltyObject/${issuer}.${customerId}`, { state: "INACTIVE" });
    if (!r.ok && r.status !== 404) console.error("Wallet desactivar:", r.status, JSON.stringify(r.json.error ?? r.json));
  } catch (err) {
    console.error("Wallet desactivar:", err instanceof Error ? err.message : err);
  }
}

/**
 * Pregunta a Google qué tarjetas ya están guardadas en algún Wallet (campo `hasUsers`) y lo anota
 * en cada cliente. Google no avisa cuando alguien guarda, por eso se consulta.
 */
export async function sincronizarWallet(): Promise<{ revisados: number; guardadas: number }> {
  const { issuer } = cfg();
  const sb = supabaseAdmin();
  const { data } = await sb.from("customers").select("id");
  const ids = (data ?? []).map((c) => c.id);
  let revisados = 0, guardadas = 0;
  for (let i = 0; i < ids.length; i += 5) {
    await Promise.all(ids.slice(i, i + 5).map(async (id) => {
      const r = await call("GET", `loyaltyObject/${issuer}.${id}`);
      if (!r.ok && r.status !== 404) return; // error de Google: se deja como estaba
      const guardada = r.ok && r.json.hasUsers === true;
      await sb.from("customers").update({ wallet_guardada: guardada, wallet_verificada_at: new Date().toISOString() }).eq("id", id);
      revisados++;
      if (guardada) guardadas++;
    }));
  }
  return { revisados, guardadas };
}
