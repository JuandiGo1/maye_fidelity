// Crea o actualiza la clase de la tarjeta en Google Wallet.
// Uso: npm run wallet:setup
import { asegurarClase } from "../src/lib/wallet";

const r = await asegurarClase();
console.log(`Clase ${r.accion}: ${r.id}`);
