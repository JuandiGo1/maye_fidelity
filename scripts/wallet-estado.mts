// Muestra el estado de revisión de la clase de la tarjeta en Google Wallet.
// Uso: npm run wallet:estado
import { estadoClase } from "../src/lib/wallet";

console.log("Estado de la clase:", await estadoClase());
