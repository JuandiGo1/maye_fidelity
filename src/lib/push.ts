import * as webpush from "web-push";
import { supabaseAdmin } from "./supabase/admin";

export const pushConfigurado = () =>
  Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && process.env.VAPID_SUBJECT);

let listo = false;
function iniciar() {
  if (listo) return;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT!, process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
  listo = true;
}

type Sub = { id: string; endpoint: string; p256dh: string; auth: string };

/** Envía una notificación a un dispositivo. Si el dispositivo ya no existe, borra la suscripción. */
export async function enviarPush(
  s: Sub,
  m: { title: string; body: string; url: string; ttlSegundos?: number },
): Promise<"ok" | "error"> {
  try {
    iniciar();
    await webpush.sendNotification(
      { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
      JSON.stringify({ title: m.title, body: m.body, url: m.url }),
      { TTL: m.ttlSegundos ?? 60 * 60 * 24 },
    );
    return "ok";
  } catch (err) {
    const status = (err as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) await supabaseAdmin().from("push_subscriptions").delete().eq("id", s.id);
    else console.error("Push:", status, err instanceof Error ? err.message : err);
    return "error";
  }
}
