# Talleres Vulcano · Piloto de citas online con formulario e IA para talleres mecánicos

Demo comercial para talleres mecánicos (multimarca, neumáticos, chapa y pintura…). Es la tercera versión del piloto, tras el restaurante (*Sal y Brasa*) y la peluquería (*Raíz*), adaptada a un taller ficticio de Benimaclet (Valencia). Todos los datos son de ejemplo.

## Qué incluye

1. **La web del taller** (`web/`), con diseño industrial y llamativo: carbón, naranja de señalización y tipografía condensada.
   - Portada con **tarjeta de cita rápida** de los 6 servicios más pedidos, garantías, servicios por categoría con precios, «Cómo trabajamos» en 4 pasos, equipo, galería, marcas, opiniones, preguntas frecuentes y contacto.
   - Página de **servicios y precios** por categorías, con filtros (puedes esperarlo, precio cerrado, mantiene la garantía, híbridos y eléctricos), buscador, «Reservar» en cada servicio y lista de precios en PDF.
   - Español e inglés, móvil primero, SEO local (`AutoRepair` y `FAQPage`).
2. **Dos formas de pedir cita en la web** (sección *Pide cita*, en pestañas):
   - **Formulario por pasos, sin IA:**
     1. Servicio(s), con suma de precio y tiempo.
     2. Día y hora con los **huecos libres reales**, y mecánico opcional.
     3. Datos del cliente y del coche: matrícula con formato de placa, marca y modelo, km, si espera o deja el coche, y síntomas.
     4. Confirmación con resguardo y botón «Añadir al calendario» (.ics).

     Los trabajos que requieren presupuesto (distribución, embrague, chapa) se envían como **solicitud** y el taller llama.
   - **Asistente con IA:** entiende síntomas («me chirrían los frenos», «se ha encendido un testigo»), busca el servicio y el hueco, y da, cambia o cancela citas. Usa Claude (`claude-haiku-5-5` por defecto).
3. **El mismo asistente por WhatsApp y por teléfono** (WhatsApp Cloud API de Meta y ElevenLabs).
4. **El panel del taller** (`/panel`, PIN 1234):
   - **Agenda por mecánico** con la pausa del mediodía y cada coche ocupando su tiempo de taller.
   - **Lista de coches del día** con matrícula, vehículo, km, trabajos, si espera o lo deja, y origen (formulario, asistente, WhatsApp, teléfono o manual).
   - **Flujo de estados:** *Recibir coche → Marcar listo → «💬 Avisar» (abre WhatsApp con el mensaje "su coche está listo") → Entregar*.
   - Indicadores: coches del día, facturación prevista, ocupación del taller, % de citas online y presupuestos pendientes.
   - Lista de **presupuestos por llamar**, citas a mano con aviso de choques, gestión del equipo (especialidades y días libres) y reglas de las citas.
   - Se actualiza solo y avisa cuando entra una cita online.

## Arrancar la demo

Hace falta Node 20 o superior.

```powershell
cd server
```
```powershell
npm install
```
```powershell
npm start
```

- Web: http://localhost:5173 · Servicios y precios: http://localhost:5173/servicios.html
- Panel: http://localhost:5173/panel (PIN 1234)

**El formulario y el panel funcionan sin clave de IA.** Para el asistente, copia `server/.env.example` como `server/.env` y pon **una** clave:
- **Claude (producción):** `ANTHROPIC_API_KEY` (console.anthropic.com).
- **Gemini gratis (solo pruebas con datos inventados):** `GEMINI_API_KEY` (aistudio.google.com/apikey).

**Para presentar:** abre la web y el panel lado a lado.
1. Pide una cita con el formulario (p. ej. «Pastillas de freno» → un día → una hora → los datos del coche): aparece al momento en el panel, con aviso.
2. Prueba el asistente escribiendo un síntoma.
3. En el panel, recibe un coche, márcalo como listo y pulsa «Avisar»: se abre el WhatsApp al cliente.

Antes de cada reunión, en *Ajustes → Restablecer datos de demo* vuelves a la agenda de ejemplo (una semana de coches y dos presupuestos pendientes).

Variables opcionales en `.env`: `AGENT_PROVIDER` (`anthropic`/`gemini`), `AGENT_MODEL`, `AGENT_EFFORT`, `PANEL_PIN`, `PORT`, y los límites `FORM_LIMIT_PER_IP`, `FORM_LIMIT_PER_DAY`, `CHAT_LIMIT_PER_IP`, `CHAT_LIMIT_PER_DAY`.

## Qué editar (todo en `web/js/data.js`)
| Qué | Dónde |
|---|---|
| Nombre, teléfono, **WhatsApp del asistente**, email, dirección, redes, año de apertura | objeto `SITE` |
| Horario (también partido) | `SITE.hours` (`dias`: 0 = domingo … 6 = sábado; `slots`: una o dos franjas) |
| Garantías y ventajas de la portada | `SITE.perks` |
| Marcas que se muestran | `SITE.brands` |
| Preguntas frecuentes y políticas (las usa también el asistente) | `SITE.policies` |
| **Servicios**: precio, «desde», tiempo de taller, etiquetas, foto, si requiere presupuesto | `SERVICES` |
| Etiquetas (puedes esperarlo, garantía, piezas aparte, presupuesto, híbridos) | `TAGS` |
| **Equipo**: nombre, puesto, foto, especialidades y días libres (sin especialidades = no recibe citas, p. ej. recepción) | `TEAM` (equipo inicial; luego se gestiona en el panel) |
| Galería y fotos principales | `GALLERY`, `HERO_IMG`, `STUDIO_IMG` (ahora Unsplash; usa rutas propias, p. ej. `img/taller.webp`) |
| Reseñas | `REVIEWS` (pon reseñas reales) |

- Los `id` de servicios y mecánicos los usan las citas guardadas: no los cambies si ya hay citas.
- Textos fijos en `web/index.html` y `web/servicios.html` (la versión inglesa va en `data-en`).
- Datos repetidos a mano en los HTML (teléfono en `tel:`, dirección, títulos SEO, canonical): búscalos al poner los reales (`talleresvulcano.example`, `962 00 00 00`, `Emili Baró`).

## Cómo funcionan las citas
- **Tiempo de taller:** suma de los servicios (aceite 45 min + filtro de habitáculo 20 min = 65 min). Ajustable en el panel.
- **Horario partido:** cada trabajo debe empezar y terminar dentro de la misma franja (mañana o tarde).
- **Asignación de mecánico:** el pedido si hace esos trabajos, trabaja ese día y está libre; si no, el que esté libre y tenga menos carga. Un trabajo con varias categorías lo hace un solo mecánico que las tenga todas.
- **Reglas** (panel → Ajustes): horas cada 30 min, 15 min de margen entre coches del mismo mecánico, 2 h de antelación mínima y 4 h de duración máxima que se confirma sola.
- **Presupuestos:** distribución, embrague, reparación de chapa y trabajos de más de 4 h entran como *pendiente* y salen en el panel en «presupuestos por llamar».
- **Cambiar o cancelar:** con el asistente, por nombre **o matrícula**.

Herramientas del asistente: `consultar_disponibilidad`, `crear_cita`, `buscar_cita`, `modificar_cita`, `cancelar_cita`, `solicitud_presupuesto`.

API pública del formulario: `GET /api/dias?servicios=a,b&profesional=auto`, `GET /api/disponibilidad?servicios=…&fecha=YYYY-MM-DD&profesional=auto` y `POST /api/citas` (con campo trampa para robots y límites por IP).

## WhatsApp
El mismo asistente atiende por WhatsApp con la API oficial de Meta (WhatsApp Cloud API). Las citas aparecen en el panel con la etiqueta 💬 WhatsApp.

1. En developers.facebook.com: *Crear app* (tipo Empresa) → producto **WhatsApp** → *Configuración de la API*. Copia:
   - el **token temporal** → `WHATSAPP_TOKEN`
   - el **identificador del número** → `WHATSAPP_PHONE_NUMBER_ID`
   - en *Configuración → Básica*, la **clave secreta de la app** → `WHATSAPP_APP_SECRET`

   Inventa un texto largo para `WHATSAPP_VERIFY_TOKEN`. Añade tu móvil en *Para* para poder probar.
2. Haz pública la dirección del servidor: publícalo en Render ([docs/despliegue.md](docs/despliegue.md)) o, en local, con `cloudflared tunnel --url http://localhost:5173`.
3. En *WhatsApp → Configuración*: URL de devolución de llamada `https://…/webhook/whatsapp`, el mismo token de verificación y suscripción al campo **messages**.
4. Reinicia el servidor: en consola debe salir `WhatsApp: activo`.

Para producción: número propio del taller verificado en Business Manager, token permanente y `SITE.whatsapp` en `data.js`. Las respuestas dentro de las 24 h desde que escribe el cliente no se cobran; los avisos que inicia el taller (recordatorios, «su coche está listo» automático) usan plantillas con coste.

## Teléfono
Guía en [docs/elevenlabs.md](docs/elevenlabs.md). Muy útil en un taller: desvía al agente las llamadas que no se contestan en 15 segundos.

## Publicar
Guía en [docs/despliegue.md](docs/despliegue.md), con `render.yaml` ya preparado. En GitHub Pages solo se vería la web estática, sin formulario, asistente ni panel.

## Cómo está hecho
| Archivo | Qué hace |
|---|---|
| `server/server.mjs` | Servidor HTTP: sirve `web/`, API del formulario (`/api/dias`, `/api/disponibilidad`, `/api/citas`), del asistente (`/api/chat`), del próximo hueco (`/api/huecos`) y del panel (`/api/panel/*`, con PIN). Límites de uso y `/healthz` |
| `server/store.mjs` | Datos (JSON en `server/data/db.json`), horario partido, tiempos, disponibilidad, asignación de mecánico, matrícula |
| `server/agent.mjs` | Asistente: prompt (sale de `data.js`), herramientas y bucle con Claude o Gemini |
| `server/whatsapp.mjs` · `server/voz.mjs` | Canales de WhatsApp y de teléfono (ElevenLabs) |
| `web/index.html` · `js/app.js` | Portada |
| `web/js/cita.js` | Formulario de cita por pasos y pestañas Formulario / Asistente |
| `web/js/chat.js` | Asistente en la web |
| `web/servicios.html` · `js/servicios.js` | Servicios y precios, filtros y PDF |
| `web/panel.html` · `js/panel.js` · `css/panel.css` | Panel del taller |
| `web/js/common.js` · `js/icons.js` · `css/styles.css` | Idioma, cabecera, pie, iconos y estilos |

**Limitaciones de esta versión:** el PIN del panel no es un sistema de usuarios; las conversaciones del asistente viven en memoria; la base de datos es un JSON (para demo); no hay recordatorios automáticos ni avisos automáticos de «coche listo» (el aviso se manda con un clic desde el panel).

## Pendiente antes de publicar para un taller real
- [ ] Fotos reales del taller, del equipo y de trabajos, y logo.
- [ ] Datos reales (teléfono, WhatsApp, dirección, horario, coordenadas `geo`, nº de registro de taller).
- [ ] Servicios, precios y tiempos reales; especialidades y días libres del equipo.
- [ ] Completar y revisar con un profesional las páginas legales (normativa de talleres, presupuestos y garantía).
- [ ] Reseñas reales y enlace a la ficha de Google.
- [ ] Revisar a mano webs de la competencia (`docs/analisis-competencia.md`).
- [ ] Pasar Lighthouse tras sustituir las imágenes.

## Estructura
```
proyecto-taller/
├── README.md
├── render.yaml                ← publicación en Render
├── docs/
│   ├── analisis-competencia.md
│   ├── despliegue.md
│   └── elevenlabs.md
├── server/                    ← formulario, asistente, panel y datos
│   ├── server.mjs · store.mjs · agent.mjs · whatsapp.mjs · voz.mjs
│   ├── .env.example           ← cópialo como .env (no va a git)
│   └── data/db.json           ← se crea solo (no va a git)
├── web/
│   ├── index.html, servicios.html, panel.html, aviso-legal.html, privacidad.html, cookies.html
│   ├── css/styles.css · css/panel.css
│   ├── js/data.js (datos editables) · common.js · icons.js · app.js · cita.js · chat.js · servicios.js · panel.js
│   └── robots.txt, sitemap.xml
└── .claude/                   ← configuración de arranque
```
