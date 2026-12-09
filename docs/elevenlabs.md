# Agente telefónico con ElevenLabs (demo)

ElevenLabs pone la voz, entiende al cliente y decide qué decir. Para consultar y gestionar citas llama a las **herramientas** de nuestro servidor (`/api/voz/*`), que usan el mismo sistema que la web, el formulario, WhatsApp y el panel. Las citas hechas por teléfono aparecen en el panel con la etiqueta **📞 Teléfono**.

Es especialmente útil en un taller: los mecánicos no pueden coger el teléfono con las manos en el motor. Lo habitual es desviar al agente las llamadas que no se contestan en 15 segundos.

## Antes de empezar
1. El servidor tiene que estar en marcha y accesible desde internet: o publicado en Render (`docs/despliegue.md`), o en local con el túnel:
   ```powershell
   cloudflared tunnel --url http://localhost:5173
   ```
   Apunta la dirección pública (la llamaremos **BASE**). Con el túnel cambia cada vez que se reinicia: entonces hay que actualizar la URL de cada herramienta en ElevenLabs.
2. En `server/.env` (o en *Environment* de Render) define `VOICE_TOOLS_KEY`: es la clave que ElevenLabs enviará en la cabecera `X-Agent-Key`.
3. El texto del agente está siempre actualizado (con servicios, precios, equipo y políticas de `web/js/data.js`) en: **BASE/api/voz/prompt**. Ábrelo en el navegador y cópialo entero.

## 1. Crear el agente
1. Crea una cuenta en **elevenlabs.io** (el plan gratuito permite probar).
2. **Agents** → **Create agent** → plantilla en blanco (*Blank*).
3. Nombre: `Talleres Vulcano · Citas`.
4. En la pestaña **Agent**:
   - **Agent language:** Spanish (Español).
   - **First message:** `Talleres Vulcano, buenas. Soy el asistente de citas. ¿Qué le pasa a su coche o qué necesita?`
   - **System prompt:** pega el texto de BASE/api/voz/prompt.
   - **LLM:** uno rápido (p. ej. un modelo *Flash/Haiku/mini*).
5. **Voice:** una voz en **español de España**.
6. **Herramientas de sistema:** activa **End call**.

## 2. Añadir las herramientas
**Tools** → **Add tool** → **Webhook**, una por fila. En todas:
- **Method:** `POST`
- **URL:** `BASE/api/voz/<nombre>` (por ejemplo `https://xxx.onrender.com/api/voz/crear_cita`)
- **Headers:** `X-Agent-Key` = el valor de `VOICE_TOOLS_KEY` (mejor como *secret*)
- **Body parameters:** los de la tabla; sus valores los rellena el agente (*LLM prompt*).

`servicios` es una lista de ids de servicio (los que aparecen entre corchetes en el prompt, p. ej. `aceite`, `pre-itv`, `pastillas`). Si ElevenLabs no permite listas, decláralo como *string* con la descripción "ids separados por comas": el servidor acepta las dos formas.

| Herramienta (name) | Descripción | Parámetros del cuerpo |
|---|---|---|
| `fecha_actual` | Fecha y hora actuales en Valencia y calendario de los próximos días. Úsala antes de gestionar cualquier cita. | (ninguno) |
| `consultar_disponibilidad` | Comprueba si hay hueco. Sin hora, devuelve las horas libres del día y, si no hay, los próximos días con hueco. | `fecha` string oblig. "YYYY-MM-DD" · `servicios` lista oblig. · `hora` string opc. "HH:MM" · `profesional` string opc. "mecánico o vacío" |
| `crear_cita` | Crea una cita confirmada, tras comprobar disponibilidad y con el sí del cliente. | `fecha` · `hora` · `servicios` · `nombre` "nombre y apellido" · `telefono` · `matricula` · `vehiculo` "marca y modelo" (todos oblig.) · `km` integer opc. · `modalidad` string oblig. "espera o deja" · `profesional` opc. · `observaciones` opc. "síntomas" |
| `buscar_cita` | Busca las citas futuras activas por nombre o matrícula. | `nombre_o_matricula` string oblig. · `fecha` string opc. |
| `modificar_cita` | Cambia una cita localizada por nombre o matrícula. Solo enviar lo que cambia. | `nombre_o_matricula` oblig. · `fecha_actual` · `hora_actual` · `fecha` · `hora` · `servicios` "lista completa nueva" · `profesional` · `observaciones` (opcionales) |
| `cancelar_cita` | Cancela una cita localizada por nombre o matrícula. | `nombre_o_matricula` oblig. · `fecha` opc. · `hora` opc. |
| `solicitud_presupuesto` | Registra una solicitud pendiente (distribución, embrague, reparación de chapa o trabajos muy largos); el taller llamará con presupuesto y día. | `fecha` · `hora` · `servicios` · `nombre` · `telefono` · `matricula` · `vehiculo` (oblig.) · `km` opc. · `observaciones` opc. |

Las herramientas responden siempre con JSON. Si algo no es posible devuelven `{"error": "..."}` con el motivo y alternativas (`horasLibresEseDia`, `proximosDiasConHueco`).

## 3. Probar sin número de teléfono
En el agente, **Test AI agent**: hablas por el micrófono del navegador. Pide por ejemplo "cambio de aceite el jueves por la mañana para un Seat Ibiza, matrícula cuatro ocho dos uno KLM" y comprueba que aparece en el panel (`/panel`) con la etiqueta 📞 Teléfono. En la consola del servidor verás cada herramienta (`voz: crear_cita → ok`).

## 4. Número de teléfono
- **Prueba:** ElevenLabs → **Phone numbers** → importar un número de **Twilio**.
- **Taller real:** número español (+34) en Twilio o por SIP, y en la operadora del taller un **desvío si no contesta** al número del agente.
