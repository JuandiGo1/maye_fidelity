// Prepara las ilustraciones de Maye Pizzas para la web.
// Uso: node scripts/prepare-assets.mjs "<carpeta con los PNG originales>"
//
// - Si el PNG trae el "cuadriculado transparente" pintado (sin alfa real), se elimina rellenando
//   desde los bordes por píxeles claros y sin color, y se redibuja el borde blanco del sticker.
// - `principal`: descarta manchas/motas sueltas y deja solo la figura más grande.
import sharp from "sharp";
import path from "node:path";

const SRC = process.argv[2];
if (!SRC) { console.error("Indica la carpeta de origen"); process.exit(1); }
const OUT = "public/brand";
const LIB = path.join(SRC, "Maye_Pizzas_elementos_individuales_transparentes");

async function cargar(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}

const tieneAlfaReal = ({ data, w, h }) => {
  let transparentes = 0;
  for (let p = 0; p < w * h; p += 7) if (data[p * 4 + 3] < 10) transparentes++;
  return transparentes > 50;
};

// Elimina fondo claro/sin color conectado a los bordes (y huecos indicados).
async function quitarCuadriculado(img, { huecos = [] } = {}) {
  const { data, w, h } = img;
  const claro = (i) => Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]) <= 14 && Math.min(data[i], data[i + 1], data[i + 2]) >= 105;
  const fuera = new Uint8Array(w * h);
  const pila = [];
  const sembrar = (x, y) => { const p = y * w + x; if (!fuera[p] && claro(p * 4)) { fuera[p] = 1; pila.push(p); } };
  for (let x = 0; x < w; x++) { sembrar(x, 0); sembrar(x, h - 1); }
  for (let y = 0; y < h; y++) { sembrar(0, y); sembrar(w - 1, y); }
  for (const [x, y] of huecos) sembrar(x, y);
  while (pila.length) {
    const p = pila.pop(), x = p % w, y = (p / w) | 0;
    if (x > 0) sembrar(x - 1, y); if (x < w - 1) sembrar(x + 1, y);
    if (y > 0) sembrar(x, y - 1); if (y < h - 1) sembrar(x, y + 1);
  }
  for (let p = 0; p < w * h; p++) if (fuera[p]) data[p * 4 + 3] = 0;

  return img;
}

// Borde blanco del sticker: distancia (chamfer 3-4) desde la figura que quedó (contorno negro).
function bordeBlanco({ data, w, h }, borde) {
    // Borde blanco del sticker: distancia (chamfer 3-4) desde la figura que quedó (contorno negro).
    const INF = 1e9, dist = new Float32Array(w * h);
    for (let p = 0; p < w * h; p++) dist[p] = data[p * 4 + 3] > 128 ? 0 : INF;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const p = y * w + x; let d = dist[p];
      if (x > 0) d = Math.min(d, dist[p - 1] + 3);
      if (y > 0) { d = Math.min(d, dist[p - w] + 3);
        if (x > 0) d = Math.min(d, dist[p - w - 1] + 4);
        if (x < w - 1) d = Math.min(d, dist[p - w + 1] + 4); }
      dist[p] = d;
    }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
      const p = y * w + x; let d = dist[p];
      if (x < w - 1) d = Math.min(d, dist[p + 1] + 3);
      if (y < h - 1) { d = Math.min(d, dist[p + w] + 3);
        if (x < w - 1) d = Math.min(d, dist[p + w + 1] + 4);
        if (x > 0) d = Math.min(d, dist[p + w - 1] + 4); }
      dist[p] = d;
    }
    const lim = borde * 3;
    for (let p = 0; p < w * h; p++) if (data[p * 4 + 3] <= 128 && dist[p] <= lim + 3) {
      const a = Math.max(0, Math.min(1, (lim + 3 - dist[p]) / 3));  // borde suavizado
      data[p * 4] = data[p * 4 + 1] = data[p * 4 + 2] = 255; data[p * 4 + 3] = Math.round(a * 255);
    }
}

function soloPrincipal({ data, w, h }) {
  const etiqueta = new Int32Array(w * h);
  let mejor = 0, mejorN = 0, n = 0;
  for (let s0 = 0; s0 < w * h; s0++) {
    if (etiqueta[s0] || data[s0 * 4 + 3] < 128) continue;
    n++; let cuenta = 0; const pila = [s0]; etiqueta[s0] = n;
    while (pila.length) {
      const p = pila.pop(); cuenta++;
      const x = p % w, y = (p / w) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const q = ny * w + nx;
        if (!etiqueta[q] && data[q * 4 + 3] >= 128) { etiqueta[q] = n; pila.push(q); }
      }
    }
    if (cuenta > mejorN) { mejorN = cuenta; mejor = n; }
  }
  const keep = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) if (etiqueta[p] === mejor) {
    const x = p % w, y = (p / w) | 0;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < w && ny < h) keep[ny * w + nx] = 1;
    }
  }
  for (let p = 0; p < w * h; p++) if (!keep[p]) data[p * 4 + 3] = 0;
}

async function procesar(origen, destino, { alto, principal = false, borde = 0, huecos = [] }) {
  let img = await cargar(origen);
  if (!tieneAlfaReal(img)) img = await quitarCuadriculado(img, { huecos });
  if (principal) soloPrincipal(img);   // primero limpia motas…
  if (borde > 0) bordeBlanco(img, borde); // …y después redibuja el borde blanco
  const png = await sharp(img.data, { raw: { width: img.w, height: img.h, channels: 4 } }).png().toBuffer();
  const info = await sharp(png).trim().resize({ height: alto, kernel: "lanczos3" }).png({ compressionLevel: 9 }).toFile(path.join(OUT, destino));
  console.log(destino.padEnd(14), `${info.width}x${info.height}`);
}

await procesar(path.join(SRC, "Chef Afrocolombiana haciendo OK.png"), "chef.png", { alto: 560, huecos: [[368, 686]] });
await procesar(path.join(SRC, "Pegajosa porción de pizza con albahaca.png"), "pizza.png", { alto: 256 });
await procesar(path.join(SRC, "Regalo Rojo con Moño Amarillo.png"), "regalo.png", { alto: 256, principal: true });
await procesar(path.join(SRC, "Corona dorada brillante con gemas rojas.png"), "corona.png", { alto: 256, principal: true, borde: 22 });
await procesar(path.join(LIB, "estrella.png"), "estrella.png", { alto: 128, principal: true });
