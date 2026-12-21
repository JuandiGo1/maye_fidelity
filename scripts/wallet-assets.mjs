// Genera las imágenes de la tarjeta de Google Wallet y las sube a un bucket público de Supabase
// (Google necesita URLs públicas HTTPS). Uso:
//   node --env-file=.env.local scripts/wallet-assets.mjs          → genera en .wallet-build/
//   node --env-file=.env.local scripts/wallet-assets.mjs --upload → genera y sube
import sharp from "sharp";
import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";

const OUT = ".wallet-build";
const W = 1032, H = 336;                       // tamaño recomendado de la imagen principal (hero)
const D = 124, GAP = 22, X0 = 36, Y0 = 33;      // círculos: diámetro, separación y margen
const C = { cream: "#FFF5E9", cheese: "#FFD51C", charcoal: "#171313", orange: "#F28B24", beige: "#EADCCB" };

const icon = async (f, size) => sharp(`public/brand/${f}`).resize({ width: size, height: size, fit: "inside" }).toBuffer();
const pizza = await icon("pizza.png", Math.round(D * 0.66));
const regalo = await icon("regalo.png", Math.round(D * 0.66));
const corona = await icon("corona.png", Math.round(D * 0.7));
const chef = await sharp("public/brand/chef.png").resize({ height: 300 }).toBuffer();
const chefW = (await sharp(chef).metadata()).width;

async function hero(n) {
  const layers = [], circles = [];
  for (let i = 1; i <= 10; i++) {
    const col = (i - 1) % 5, row = Math.floor((i - 1) / 5);
    const x = X0 + col * (D + GAP), y = Y0 + row * (D + GAP), cx = x + D / 2, cy = y + D / 2;
    const hito = i === 5 || i === 10, lograda = i <= n;
    if (hito) circles.push(`<circle cx="${cx}" cy="${cy}" r="${D / 2 - 3}" fill="${C.cheese}" stroke="${C.charcoal}" stroke-width="6"/>`);
    else if (lograda) circles.push(`<circle cx="${cx}" cy="${cy}" r="${D / 2 - 3}" fill="#fff" stroke="${C.orange}" stroke-width="5"/>`);
    else circles.push(`<circle cx="${cx}" cy="${cy}" r="${D / 2 - 3}" fill="${C.beige}" stroke="${C.charcoal}" stroke-opacity="0.3" stroke-width="4" stroke-dasharray="10 9"/>`);
    const ic = hito ? (i === 5 ? regalo : corona) : lograda ? pizza : null;
    if (ic) {
      const m = await sharp(ic).metadata();
      layers.push({ input: ic, left: Math.round(cx - m.width / 2), top: Math.round(cy - m.height / 2) });
    }
    if (hito && lograda) { // insignia ✓ de premio alcanzado
      const bx = x + D - 16, by = y + 16;
      circles.push(`<circle cx="${bx}" cy="${by}" r="19" fill="${C.charcoal}"/><path d="M${bx - 9} ${by} l6 7 l12 -14" fill="none" stroke="${C.cheese}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`);
    }
  }
  const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${circles.join("")}</svg>`);
  // el SVG va debajo de los íconos: se compone primero el SVG y luego los íconos y la chef
  const base = await sharp({ create: { width: W, height: H, channels: 4, background: C.cream } })
    .composite([{ input: svg, left: 0, top: 0 }, ...layers, { input: chef, left: W - chefW - 40, top: 18 }])
    .png({ compressionLevel: 9 }).toBuffer();
  return base;
}

fs.mkdirSync(OUT, { recursive: true });
const files = {};
for (let n = 0; n <= 10; n++) { files[`hero-${n}.png`] = await hero(n); fs.writeFileSync(`${OUT}/hero-${n}.png`, files[`hero-${n}.png`]); }
files["logo.png"] = await sharp("public/brand/logo-circle.png").resize(660, 660, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
fs.writeFileSync(`${OUT}/logo.png`, files["logo.png"]);
console.log("generadas:", Object.keys(files).length, "imágenes en", OUT);

if (process.argv.includes("--upload")) {
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const { error: be } = await sb.storage.createBucket("wallet", { public: true });
  if (be && !/already exists/i.test(be.message)) { console.error("bucket:", be.message); process.exit(1); }
  for (const [name, buf] of Object.entries(files)) {
    const { error } = await sb.storage.from("wallet").upload(name, buf, { contentType: "image/png", upsert: true, cacheControl: "3600" });
    if (error) { console.error("subida", name, error.message); process.exit(1); }
  }
  console.log("subidas a:", `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/wallet/`);
}
