# Guía: cuenta de Google Wallet (Loyalty Cards)

Todo es gratis. La aprobación para producción puede tardar unos días, así que conviene empezar ya.

## 1. Crear la cuenta de emisor (Issuer)
1. Entra a https://pay.google.com/business/console con una cuenta de Google del negocio.
2. Si te pide crear un perfil de negocio, hazlo (nombre del restaurante, país Colombia).
3. Ve a **Google Wallet API** y acepta los términos. Aparece tu **Issuer ID** (número largo). Cópialo.
4. Mientras no esté aprobado queda en **modo demo**: solo funciona para cuentas de prueba que agregues en *Configuración > Cuentas de prueba* (agrega tu Gmail y el de quien pruebe).

## 2. Habilitar la API y crear el service account (Google Cloud)
1. https://console.cloud.google.com → crea un proyecto (ej. `maye-fidelity`).
2. **APIs y servicios > Biblioteca** → busca **Google Wallet API** → Habilitar.
3. **IAM y administración > Cuentas de servicio** → Crear cuenta de servicio (ej. `wallet-issuer`). Sin roles.
4. Entra a la cuenta creada → pestaña **Claves** → Agregar clave → JSON. Se descarga un archivo: **es secreto, no lo subas al repo**.
5. Del JSON necesito `client_email` y `private_key`.

## 3. Dar permiso al service account en Wallet
1. En la consola de Wallet → **Usuarios** (o *Gestionar acceso*) → Invitar.
2. Pega el `client_email` del service account y dale rol **Desarrollador** (o Administrador).

## 4. Qué me pasas
- Issuer ID
- `client_email` y `private_key` (los pones tú en `.env.local`, no me los pegues en el chat)
- Logo del restaurante (PNG cuadrado, mín. 660x660, fondo transparente o sólido)
- Color de marca (hex)

## 5. Publicación
Cuando la tarjeta funcione en modo demo, en la consola pide **acceso a producción** (envías capturas de la tarjeta). Hasta entonces solo la ven las cuentas de prueba.
