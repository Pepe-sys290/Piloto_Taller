// Canal de WhatsApp (WhatsApp Cloud API de Meta): el mismo agente que el chat de la web.
// Meta envía cada mensaje a POST /webhook/whatsapp; el agente responde y se contesta con la API de mensajes.
//
// Variables en server/.env:
//   WHATSAPP_TOKEN            token de acceso (temporal de 24 h para probar, o de usuario del sistema para producción)
//   WHATSAPP_PHONE_NUMBER_ID  "Identificador del número de teléfono" (no es el número)
//   WHATSAPP_VERIFY_TOKEN     texto que inventas tú y pones igual al configurar el webhook en Meta
//   WHATSAPP_APP_SECRET       clave secreta de la app (Configuración > Básica). Recomendado: verifica que los avisos vienen de Meta
//   WHATSAPP_API_VERSION      opcional, por defecto v27.0
import crypto from "node:crypto";
import { chat } from "./agent.mjs";
import { SITE_DATA } from "./store.mjs";

const env = process.env;
const API = () => `${env.WHATSAPP_API_BASE || "https://graph.facebook.com"}/${env.WHATSAPP_API_VERSION || "v27.0"}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
export const whatsappEnabled = () => !!(env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID && env.WHATSAPP_VERIFY_TOKEN);

// En los registros no se guarda el número completo del cliente
const mask = (n) => String(n || "").slice(0, 4) + "…" + String(n || "").slice(-3);
const seen = new Set();          // Meta puede reenviar el mismo aviso: se ignoran los repetidos
const queues = new Map();        // mensajes de un mismo cliente se procesan en orden, de uno en uno

function rawBody(req) {
  return new Promise((ok, ko) => {
    const chunks = []; let size = 0;
    req.on("data", (c) => { size += c.length; if (size > 1e6) { ko(new Error("too big")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => ok(Buffer.concat(chunks)));
  });
}
function validSignature(req, buf) {
  if (!env.WHATSAPP_APP_SECRET) return true;
  const sig = String(req.headers["x-hub-signature-256"] || "");
  const exp = "sha256=" + crypto.createHmac("sha256", env.WHATSAPP_APP_SECRET).update(buf).digest("hex");
  return sig.length === exp.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(exp));
}

async function graph(body) {
  const r = await fetch(API(), { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + env.WHATSAPP_TOKEN }, body: JSON.stringify(body) });
  if (!r.ok) console.error("whatsapp: error al enviar", r.status, (await r.text().catch(() => "")).slice(0, 400));
  else if (body.type === "text") console.log("whatsapp: respuesta enviada ✔");
  return r.ok;
}
// WhatsApp usa *negrita* con un asterisco y admite hasta 4096 caracteres por mensaje
const toWhatsApp = (t) => String(t).replace(/\*\*(.+?)\*\*/g, "*$1*").replace(/^#+\s*/gm, "");
async function sendText(to, text) {
  const t = toWhatsApp(text);
  for (let i = 0; i < t.length; i += 4000) await graph({ messaging_product: "whatsapp", to, type: "text", text: { body: t.slice(i, i + 4000) } });
}
// Marca como leído y muestra "escribiendo…" mientras piensa el agente
const markRead = (id) => graph({ messaging_product: "whatsapp", status: "read", message_id: id, typing_indicator: { type: "text" } });

async function handleMessage(m) {
  const from = m.from;
  if (m.type !== "text") {
    await sendText(from, "Perdona, por aquí solo puedo leer mensajes de texto. ¿Me lo escribes? 🙂");
    return;
  }
  markRead(m.id).catch(() => {});
  try {
    const r = await chat("wa:" + from, m.text.body, { canal: "whatsapp" });
    await sendText(from, r.texto);
  } catch (e) {
    console.error("whatsapp agente:", e?.status || "", e?.message);
    await sendText(from, `Perdona, ahora mismo no puedo responder. Llámanos al ${SITE_DATA.SITE.phoneDisplay} y te atendemos.`);
  }
}
function enqueue(from, job) {
  const prev = queues.get(from) || Promise.resolve();
  const next = prev.then(job, job).finally(() => { if (queues.get(from) === next) queues.delete(from); });
  queues.set(from, next);
}

// Devuelve true si la petición era para WhatsApp (y ya está respondida)
export async function whatsappRoute(req, res, url) {
  if (url.pathname !== "/webhook/whatsapp") return false;

  // 1) Verificación del webhook al configurarlo en Meta
  if (req.method === "GET") {
    const q = url.searchParams;
    if (q.get("hub.mode") === "subscribe" && env.WHATSAPP_VERIFY_TOKEN && q.get("hub.verify_token") === env.WHATSAPP_VERIFY_TOKEN) {
      console.log("whatsapp: webhook verificado por Meta ✔");
      res.writeHead(200, { "Content-Type": "text/plain" }); res.end(q.get("hub.challenge"));
    } else { console.error("whatsapp: verificación rechazada (el identificador de verificación no coincide con WHATSAPP_VERIFY_TOKEN)"); res.writeHead(403); res.end(); }
    return true;
  }
  if (req.method !== "POST") { res.writeHead(405); res.end(); return true; }

  // 2) Mensajes entrantes: se responde 200 enseguida y se procesa después
  const buf = await rawBody(req);
  if (!validSignature(req, buf)) { console.error("whatsapp: aviso rechazado por firma no válida (revisa WHATSAPP_APP_SECRET)"); res.writeHead(401); res.end(); return true; }
  res.writeHead(200); res.end();
  if (!whatsappEnabled()) { console.error("whatsapp: faltan variables WHATSAPP_* en .env"); return true; }

  let body; try { body = JSON.parse(buf.toString("utf8")); } catch { return true; }
  for (const entry of body.entry || []) for (const ch of entry.changes || []) {
    const v = ch.value || {};
    // Avisos de entrega: si un mensaje nuestro no llega, Meta dice por qué
    for (const st of v.statuses || []) {
      if (st.status === "failed") console.error("whatsapp: no entregado a", mask(st.recipient_id), JSON.stringify(st.errors || []));
    }
    for (const m of v.messages || []) {
      if (seen.has(m.id)) continue;
      seen.add(m.id); if (seen.size > 5000) seen.delete(seen.values().next().value);
      // descarta mensajes antiguos que Meta reintenta tras una caída (más de 10 min)
      if (m.timestamp && Date.now() / 1000 - +m.timestamp > 600) continue;
      console.log(`whatsapp: mensaje recibido de ${mask(m.from)} (${m.type})`);
      enqueue(m.from, () => handleMessage(m));
    }
  }
  return true;
}
