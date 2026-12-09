// Canal de teléfono (ElevenLabs Agents): ElevenLabs pone la voz y el "cerebro" de la llamada,
// y usa estas herramientas (webhooks) para consultar y gestionar citas en el mismo sistema que la web y el panel.
//
//   GET  /api/voz/prompt          → texto del agente de voz para pegar en ElevenLabs (siempre al día con los servicios)
//   POST /api/voz/<herramienta>   → herramientas; requieren la cabecera X-Agent-Key = VOICE_TOOLS_KEY (.env)
import { runTool, salonInfo, dateContext, TOOLS } from "./agent.mjs";
import * as S from "./store.mjs";

const env = process.env;
export const vozEnabled = () => !!env.VOICE_TOOLS_KEY;

function voicePrompt() {
  const { SITE } = S.SITE_DATA;
  return `ESTÁS ATENDIENDO EL TELÉFONO de ${SITE.fullName}. Hablas, no escribes: las indicaciones de formato de chat de más abajo no aplican.

Cómo hablar por teléfono:
- Castellano de España, cercano y profesional. Frases cortas y una sola pregunta cada vez. Nada de listas, emojis ni símbolos.
- Fechas y horas en lenguaje natural: "el martes quince de diciembre a las ocho y media". Precios en palabras: "setenta y nueve euros". Duraciones: "unos cuarenta y cinco minutos".
- Al empezar a gestionar cualquier cita llama a la herramienta fecha_actual para saber qué día es hoy y qué fecha corresponde a "el lunes", "mañana", etc.
- Servicios: las herramientas usan los ids de la lista (por ejemplo aceite o pre-itv). Nunca digas los ids en voz alta: di el nombre del servicio.
- Nombre y apellido: pregúntalos siempre. Si el apellido no se entiende bien, pide que lo deletree.
- Teléfono: pregúntalo siempre (aunque llame desde un número, puede querer otro). Repítelo cifra a cifra, en grupos de tres, y pide confirmación.
- Matrícula: pídela y repítela despacio, números y letras por separado ("cuatro, ocho, dos, uno; ka, ele, eme"), y confirma. Pregunta también marca y modelo.
- Antes de crear, cambiar o cancelar, resume en una frase y espera un "sí".
- Si el cliente quiere hablar con una persona, o algo se complica, ofrece que llame en horario al ${SITE.phoneDisplay} o que escriba por WhatsApp.
- Cuando el cliente se despida o ya esté todo, despídete con amabilidad y termina la llamada.
- Mientras usas una herramienta puedes decir algo breve como "un momento, lo miro".

Herramientas: fecha_actual, consultar_disponibilidad, crear_cita, buscar_cita, modificar_cita, cancelar_cita, solicitud_presupuesto. Si una herramienta devuelve "error", explícaselo al cliente con naturalidad y propón alternativas.

---

${salonInfo()}`;
}

// ElevenLabs puede omitir parámetros opcionales, mandar números como texto o listas como "a, b": se normaliza antes de usar
function normalize(name, body) {
  const t = TOOLS.find((x) => x.name === name);
  const out = {};
  for (const [k, schema] of Object.entries(t.input_schema.properties)) {
    let v = body[k];
    if (v === undefined || v === "" || v === "null") v = null;
    const types = [].concat(schema.type);
    if (v != null && types.includes("integer")) v = parseInt(v, 10);
    if (v != null && types.includes("array") && !Array.isArray(v)) {
      try { const j = JSON.parse(v); v = Array.isArray(j) ? j : [String(j)]; } catch { v = String(v).split(/[,;]+/).map((x) => x.trim()).filter(Boolean); }
    }
    if (v == null && !types.includes("null")) v = types.includes("integer") ? NaN : types.includes("array") ? [] : "";
    out[k] = v;
  }
  return out;
}

function readJson(req) {
  return new Promise((ok, ko) => {
    let b = ""; req.setEncoding("utf8"); req.on("data", (c) => { b += c; if (b.length > 1e5) { ko(new Error("too big")); req.destroy(); } });
    req.on("end", () => { try { ok(b ? JSON.parse(b) : {}); } catch (e) { ko(e); } });
  });
}
const json = (res, code, obj) => { res.writeHead(code, { "Content-Type": "application/json; charset=utf-8" }); res.end(JSON.stringify(obj)); };

export async function vozRoute(req, res, url) {
  if (!url.pathname.startsWith("/api/voz/")) return false;
  const name = url.pathname.slice("/api/voz/".length);

  if (name === "prompt" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" }); res.end(voicePrompt()); return true;
  }
  if (!vozEnabled()) { json(res, 503, { error: "Canal de voz desactivado: falta VOICE_TOOLS_KEY en .env" }); return true; }
  if (req.headers["x-agent-key"] !== env.VOICE_TOOLS_KEY) { console.error("voz: llamada rechazada (clave X-Agent-Key incorrecta)"); json(res, 401, { error: "Clave no válida" }); return true; }
  if (req.method !== "POST") { json(res, 405, { error: "Usa POST" }); return true; }

  let body; try { body = await readJson(req); } catch { json(res, 400, { error: "JSON no válido" }); return true; }

  if (name === "fecha_actual") { json(res, 200, { contexto: dateContext() }); return true; }
  if (!TOOLS.some((t) => t.name === name)) { json(res, 404, { error: "Herramienta desconocida" }); return true; }

  const events = [];
  let out;
  try { out = runTool(name, normalize(name, body), events, { canal: "telefono" }); }
  catch (e) { console.error("voz", name, e); out = { error: "Error interno" }; }
  console.log(`voz: ${name} → ${out.error ? "error: " + out.error : "ok"}`);
  json(res, 200, out); // siempre 200: el agente lee "error" y se lo explica al cliente
  return true;
}
