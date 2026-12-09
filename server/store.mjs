// Almacén de datos del piloto: mecánicos, citas y ajustes en un JSON local.
// Toda la lógica de horarios (también partidos), duración de servicios, disponibilidad y asignación de mecánico
// vive aquí, y la usan el asistente (web, WhatsApp y teléfono), el formulario de cita y el panel.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
export const WEB_DIR = path.resolve(here, "../web");
const DATA_DIR = path.join(here, "data");
const DB_FILE = path.join(DATA_DIR, "db.json");
export const TZ = "Europe/Madrid";

/* ---------- Datos del taller (misma fuente que la web: web/js/data.js) ---------- */
export function loadSite() {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(WEB_DIR, "js/data.js"), "utf8"), ctx);
  return ctx.window;
}
export const SITE_DATA = loadSite();

// Catálogo plano de servicios (cada uno sabe su categoría)
export const SERVICE_LIST = SITE_DATA.SERVICES.flatMap((c) => c.items.map((i) => ({ ...i, cat: c.id, catTitle: c.title })));
export const BOOKABLE = SERVICE_LIST.filter((s) => s.reservable !== false);
export const svc = (id) => SERVICE_LIST.find((s) => s.id === id);

/* ---------- Utilidades de fecha/hora ---------- */
export const toMin = (t) => { const [h, m] = String(t).split(":").map(Number); return h * 60 + m; };
export const toHHMM = (m) => { m = ((m % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
export const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "") && !isNaN(new Date(s + "T12:00:00Z"));
export const isTime = (s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s || "");
export function nowLocal() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}
export function addDays(date, n) { const d = new Date(date + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
export const weekday = (date) => new Date(date + "T12:00:00Z").getUTCDay();
export const fmtDate = (date) => new Date(date + "T12:00:00Z").toLocaleDateString("es-ES", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
export const normPhone = (s) => String(s || "").replace(/\D/g, "").slice(-9);
export const normPlate = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const norm = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

// Franjas de apertura de un día (["08:00–14:00", "15:30–19:30"])
export function windowsFor(date) {
  const wd = weekday(date);
  const row = SITE_DATA.SITE.hours.find((h) => h.dias.includes(wd));
  return row ? row.slots : [];
}
const parseWin = (w) => { const [a, b] = w.split(/[–-]/).map((x) => toMin(x.trim())); return [a, b <= a ? b + 1440 : b]; };

/* ---------- Base de datos ---------- */
const DEFAULT_SETTINGS = {
  intervaloMin: 30,           // cada cuántos minutos se ofrecen horas de entrada
  margenMin: 15,              // tiempo entre un coche y el siguiente del mismo mecánico (recepción, prueba, limpieza del puesto)
  antelacionMinMin: 120,      // no se reserva para dentro de menos de X min
  duracionMaxAgenteMin: 240   // trabajos más largos: quedan como solicitud de presupuesto
};
const defaultStaff = () => SITE_DATA.TEAM.map((t) => ({ id: t.id, nombre: t.name, rol: t.role.es, cats: [...t.cats], libre: [...(t.libre || [])], activo: true }));

let db = null;
export const newId = (p) => p + crypto.randomBytes(4).toString("hex");
function newCode() {
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let c; do { c = "TV-" + Array.from(crypto.randomBytes(4), (b) => A[b % A.length]).join(""); } while (db && db.citas.some((r) => r.codigo === c));
  return c;
}

// Duración, precio y categorías de una lista de servicios
export function summarize(ids) {
  const l = (ids || []).map(svc).filter(Boolean);
  return { min: l.reduce((s, x) => s + x.min, 0), precio: l.reduce((s, x) => s + x.p, 0), desde: l.some((x) => x.desde),
    cats: [...new Set(l.map((x) => x.cat))], nombres: l.map((x) => x.n.es), consulta: l.some((x) => x.consulta) };
}

function seedCitas(d) {
  const today = nowLocal().date, now = toMin(nowLocal().time);
  const clients = [
    ["Laura Martínez", "611223344", "4821 KLM", "Seat Ibiza 2019", 58200], ["Jordi Puig", "622334455", "1593 JHT", "Volkswagen Golf 2016", 142300],
    ["Carmen Ruiz", "633445566", "7710 LBC", "Toyota C-HR híbrido 2021", 39800], ["Tom Becker", "644556677", "2268 HZX", "Ford Focus 2014", 176500],
    ["Ana Soler", "655667788", "5530 MDF", "Kia Niro EV 2023", 21400], ["Miguel Ortega", "666778899", "9042 GTR", "Renault Mégane 2011", 203900],
    ["Sofía Navarro", "677889900", "3317 KXP", "Peugeot 2008 2020", 61200], ["David Gil", "688990011", "6604 JZN", "BMW Serie 1 2017", 118700],
    ["Elena Vidal", "699001122", "8125 LHW", "Dacia Sandero 2022", 33600], ["Pau Ferrer", "600112233", "4470 FWS", "Citroën Berlingo 2008", 251000],
    ["Marta Llopis", "612345678", "1188 MBK", "Hyundai Tucson 2023", 18900], ["Hugo Ribes", "667890123", "2905 HPL", "Opel Corsa 2013", 167300]
  ];
  const notes = { aceite: "Usa aceite 5W30 longlife.", "pre-itv": "Tiene la ITV el día 20.", pastillas: "Chirría al frenar.", diagnosis: "Testigo de motor encendido desde ayer.",
    "aire-acondicionado": "No enfría bien.", "montaje-4": "Trae los neumáticos comprados.", "presupuesto-chapa": "Golpe en la aleta trasera derecha (parte amistoso).", valoracion: "Ruido metálico en badenes." };
  // [hora, servicios, origen, modalidad]
  const plan = [
    ["08:00", ["revision-oficial"], "agente", "deja"], ["08:00", ["discos-pastillas"], "manual", "deja"], ["08:30", ["aceite"], "agente", "espera"],
    ["09:00", ["montaje-4", "alineacion"], "formulario", "espera"], ["09:30", ["presupuesto-chapa"], "formulario", "espera"], ["10:00", ["diagnosis"], "agente", "espera"],
    ["10:00", ["pulido-faros"], "manual", "espera"], ["10:30", ["pre-itv"], "formulario", "espera"], ["11:00", ["pastillas"], "agente", "espera"],
    ["11:30", ["aire-acondicionado"], "agente", "espera"], ["12:00", ["bateria"], "manual", "espera"], ["12:30", ["pinchazo"], "formulario", "espera"],
    ["15:30", ["amortiguadores"], "agente", "deja"], ["16:00", ["aceite", "filtro-habitaculo"], "formulario", "espera"], ["16:00", ["hibrido"], "agente", "deja"],
    ["16:30", ["valoracion"], "agente", "espera"], ["17:00", ["cambio-ruedas"], "formulario", "espera"], ["17:30", ["electricidad"], "manual", "espera"],
    ["18:00", ["liquido-frenos"], "agente", "espera"]
  ];
  let k = 0;
  for (let o = 0; o < 8; o++) {
    const date = addDays(today, o);
    if (!windowsFor(date).length) continue;
    plan.forEach(([hora, servicios, origen, modalidad], i) => {
      if ((i * 7 + o * 3) % 5 >= 3) return;           // ~60 % de ocupación: deja huecos variados cada día
      const sum = summarize(servicios);
      if (!startTimes(date, sum.min, d.ajustes).includes(hora)) return;
      const a = assignStaff(d, date, hora, servicios, null);
      if (!a) return;
      const [nombre, telefono, matricula, vehiculo, km] = clients[k++ % clients.length];
      const end = toMin(hora) + sum.min, past = date === today && end <= now;
      const estado = past ? (i % 3 ? "entregado" : "listo") : date === today && toMin(hora) <= now ? "en_taller" : "confirmada";
      d.citas.push({ id: newId("c"), codigo: newCode(), fecha: date, hora, servicios, duracion: sum.min, precio: sum.precio, desde: sum.desde,
        profesional: a.profesional, elegido: false, nombre, telefono, email: "", matricula, vehiculo, km: km + o * 37, modalidad,
        estado, observaciones: (i + o) % 2 ? notes[servicios[0]] || "" : "", notasInternas: "",
        origen, canal: origen === "agente" ? ["web", "whatsapp", "telefono"][(i + o) % 3] : origen === "formulario" ? "formulario" : null,
        creada: new Date().toISOString(), actualizada: new Date().toISOString() });
    });
  }
  // dos solicitudes de presupuesto pendientes de confirmar
  const f1 = addDays(today, 3), f2 = addDays(today, 5);
  const pend = (fecha, hora, servicios, nombre, telefono, matricula, vehiculo, km, observaciones, canal) => d.citas.push({ id: newId("c"), codigo: newCode(), fecha, hora, servicios,
    duracion: summarize(servicios).min, precio: summarize(servicios).precio, desde: true, profesional: null, elegido: false, nombre, telefono, email: "", matricula, vehiculo, km, modalidad: "deja",
    estado: "pendiente", observaciones, notasInternas: "", origen: canal === "formulario" ? "formulario" : "agente", canal, creada: new Date().toISOString(), actualizada: new Date().toISOString() });
  pend(windowsFor(f1).length ? f1 : addDays(f1, 1), "08:00", ["distribucion"], "Raúl Benet", "634112233", "7741 HBN", "Seat León 1.6 TDI 2015", 158000, "Le toca la distribución por kilómetros. ¿Tenéis coche de sustitución?", "whatsapp");
  pend(windowsFor(f2).length ? f2 : addDays(f2, 1), "09:00", ["embrague"], "Nuria Pastor", "645223344", "3390 JKS", "Renault Clio 2016", 121500, "El embrague patina en cuesta.", "formulario");
}

export function load() {
  if (db) return db;
  try { db = JSON.parse(fs.readFileSync(DB_FILE, "utf8")); }
  catch { db = null; }
  if (!db || !Array.isArray(db.citas) || !Array.isArray(db.profesionales)) resetDemo();
  db.ajustes = { ...DEFAULT_SETTINGS, ...(db.ajustes || {}) };
  return db;
}
export function save() { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(DB_FILE + ".tmp", JSON.stringify(db, null, 2)); fs.renameSync(DB_FILE + ".tmp", DB_FILE); }
export function resetDemo() {
  db = { profesionales: defaultStaff(), ajustes: { ...DEFAULT_SETTINGS }, citas: [] };
  seedCitas(db);
  save();
  return db;
}

/* ---------- Horarios y disponibilidad ---------- */
export const ACTIVE = ["confirmada", "en_taller", "pendiente"]; // citas vivas: ocupan al mecánico
export const DONE = ["listo", "entregado"];                     // trabajo terminado

// Horas en las que puede entrar un coche para un trabajo de "dur" minutos (debe acabar dentro de la misma franja)
export function startTimes(date, dur = 0, s = load().ajustes) {
  const out = [];
  for (const w of windowsFor(date)) {
    const [a, b] = parseWin(w);
    for (let t = a; t + Math.max(dur, s.intervaloMin) <= b && t < 1440; t += s.intervaloMin) out.push(toHHMM(t));
  }
  return out;
}

const staffById = (d, id) => d.profesionales.find((p) => p.id === id);
export const staffName = (id, d = load()) => staffById(d, id)?.nombre || null;
// Encuentra un mecánico por id, nombre completo o solo el nombre ("Andrea")
export function findStaff(q, d = load()) {
  const n = norm(q); if (!n) return null;
  return d.profesionales.find((p) => p.id === n || norm(p.nombre) === n) || d.profesionales.find((p) => norm(p.nombre).split(" ")[0] === n.split(" ")[0]) || null;
}
export const canDo = (p, cats, date) => p.activo && p.cats.length > 0 && !(date && p.libre.includes(weekday(date))) && cats.every((c) => p.cats.includes(c));

// ¿Está libre el mecánico de start a start+dur, respetando el margen entre trabajos?
function staffFree(d, staffId, date, start, dur, excludeId) {
  const m = d.ajustes.margenMin, end = start + dur;
  return !d.citas.some((r) => r.id !== excludeId && r.fecha === date && r.profesional === staffId && (ACTIVE.includes(r.estado) || DONE.includes(r.estado)) &&
    start < toMin(r.hora) + r.duracion + m && toMin(r.hora) < end + m);
}
export const bookedMinutes = (d, staffId, date) => d.citas.filter((r) => r.fecha === date && r.profesional === staffId && (ACTIVE.includes(r.estado) || DONE.includes(r.estado))).reduce((s, r) => s + r.duracion, 0);

// Elige mecánico: el pedido si puede, o el que esté libre, haga esos trabajos y tenga menos carga ese día
export function assignStaff(d, date, time, ids, prefer, excludeId, dur) {
  const sum = summarize(ids), min = dur || sum.min, start = toMin(time);
  const list = d.profesionales.filter((p) => (!prefer || p.id === prefer) && canDo(p, sum.cats, date) && staffFree(d, p.id, date, start, min, excludeId));
  if (!list.length) return null;
  list.sort((a, b) => bookedMinutes(d, a.id, date) - bookedMinutes(d, b.id, date));
  return { profesional: list[0].id, nombre: list[0].nombre, duracion: min, precio: sum.precio, desde: sum.desde };
}

// Comprueba si se puede dar una cita. Devuelve { ok, motivo?, asignacion? }
export function checkSlot(date, time, ids, prefer, { excludeId, ignoreRules, dur } = {}) {
  const d = load(), s = d.ajustes, now = nowLocal();
  if (!isDate(date)) return { ok: false, motivo: "fecha_invalida" };
  if (!isTime(time)) return { ok: false, motivo: "hora_invalida" };
  if (!Array.isArray(ids) || !ids.length || ids.some((id) => !svc(id))) return { ok: false, motivo: "servicio_inexistente" };
  if (ids.some((id) => svc(id).reservable === false)) return { ok: false, motivo: "servicio_no_reservable" };
  const sum = summarize(ids), min = dur || sum.min;
  if (!ignoreRules) {
    if (date < now.date || (date === now.date && toMin(time) < toMin(now.time) + s.antelacionMinMin)) return { ok: false, motivo: "fecha_pasada_o_muy_proxima" };
    if (date > addDays(now.date, 60)) return { ok: false, motivo: "demasiado_lejos" };
    if (!windowsFor(date).length) return { ok: false, motivo: "cerrado_ese_dia" };
    if (!startTimes(date, min).includes(time)) return { ok: false, motivo: "hora_fuera_de_horario" };
  }
  if (prefer) {
    const p = staffById(d, prefer);
    if (!p || !p.activo || !p.cats.length) return { ok: false, motivo: "profesional_inexistente" };
    if (!sum.cats.every((c) => p.cats.includes(c))) return { ok: false, motivo: "profesional_no_hace_servicio" };
    if (p.libre.includes(weekday(date))) return { ok: false, motivo: "profesional_libra_ese_dia" };
  }
  const a = assignStaff(d, date, time, ids, prefer, excludeId, min);
  if (a) return { ok: true, asignacion: a };
  if (!d.profesionales.some((p) => canDo(p, sum.cats))) return { ok: false, motivo: "nadie_hace_servicio" };
  return { ok: false, motivo: prefer ? "profesional_ocupado" : "sin_hueco" };
}

// Horas libres de un día (para ofrecer alternativas y para el formulario)
export function freeTimes(date, ids, prefer, excludeId) {
  const min = summarize(ids).min;
  return startTimes(date, min).filter((t) => checkSlot(date, t, ids, prefer, { excludeId }).ok);
}
// Próximos días con hueco (fecha y primeras horas libres)
export function nextDays(fromDate, ids, prefer, n = 3, excludeId) {
  const out = [];
  for (let i = 0; i < 30 && out.length < n; i++) {
    const f = addDays(fromDate, i), l = windowsFor(f).length ? freeTimes(f, ids, prefer, excludeId) : [];
    if (l.length) out.push({ fecha: f, dia: fmtDate(f), primeras: l.slice(0, 4), total: l.length });
  }
  return out;
}

/* ---------- Operaciones sobre citas ---------- */
const VEHICLE_KEYS = ["matricula", "vehiculo", "km", "modalidad", "email"];
export function createCita(data) {
  const d = load(), ts = new Date().toISOString(), sum = summarize(data.servicios);
  const r = { id: newId("c"), codigo: newCode(), fecha: data.fecha, hora: data.hora, servicios: [...data.servicios], duracion: +data.duracion || sum.min, precio: sum.precio, desde: sum.desde,
    profesional: data.profesional || null, elegido: !!data.elegido, nombre: String(data.nombre || "").trim(), telefono: String(data.telefono || "").trim(),
    email: String(data.email || "").trim(), matricula: normPlate(data.matricula), vehiculo: String(data.vehiculo || "").trim().slice(0, 80),
    km: data.km === "" || data.km == null ? null : Math.max(0, parseInt(data.km, 10) || 0), modalidad: data.modalidad === "deja" ? "deja" : "espera",
    estado: data.estado || "confirmada", observaciones: String(data.observaciones || "").trim().slice(0, 600), notasInternas: String(data.notasInternas || "").trim(),
    origen: data.origen || "manual", canal: data.canal || null, creada: ts, actualizada: ts };
  d.citas.push(r); save();
  return r;
}
export function updateCita(id, changes) {
  const d = load(), r = d.citas.find((x) => x.id === id);
  if (!r) return null;
  for (const k of ["fecha", "hora", "servicios", "duracion", "profesional", "elegido", "nombre", "telefono", "estado", "observaciones", "notasInternas", ...VEHICLE_KEYS]) if (changes[k] !== undefined) r[k] = changes[k];
  if (changes.matricula !== undefined) r.matricula = normPlate(changes.matricula);
  if (changes.km !== undefined) r.km = changes.km === "" || changes.km == null ? null : Math.max(0, parseInt(changes.km, 10) || 0);
  if (changes.servicios) { const sum = summarize(r.servicios); r.precio = sum.precio; r.desde = sum.desde; if (changes.duracion === undefined) r.duracion = sum.min; }
  r.duracion = +r.duracion; r.actualizada = new Date().toISOString(); save();
  return r;
}

// Busca citas futuras activas por nombre o por matrícula (sin distinguir mayúsculas, acentos ni espacios).
const normName = (x) => norm(x).replace(/[^a-z0-9ñ ]/g, " ").split(/\s+/).filter(Boolean);
export function findCitas(q, fecha, hora) {
  const words = normName(q), plate = normPlate(q), today = nowLocal().date;
  if (!words.length) return [];
  return load().citas.filter((r) => {
    if (r.fecha < today || !ACTIVE.includes(r.estado)) return false;
    if (fecha && r.fecha !== fecha) return false;
    if (hora && r.hora !== hora) return false;
    if (plate.length >= 4 && r.matricula && r.matricula === plate) return true;
    const n = normName(r.nombre);
    return words.every((w) => n.includes(w)) || n.every((w) => words.includes(w));
  }).sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
}

// Reglas de identificación: nombre + al menos un apellido, teléfono de 9 dígitos o más y matrícula
export function validName(n) { return String(n || "").trim().split(/\s+/).filter((w) => /\p{L}{2,}/u.test(w)).length >= 2; }
export function validPhone(t) { return String(t || "").replace(/\D/g, "").length >= 9; }
export function validPlate(p) { const x = normPlate(p); return x.length >= 4 && x.length <= 10 && /\d/.test(x) && /[A-Z]/.test(x); }
export const validEmail = (e) => !e || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e).trim());
export const ID_ERROR = "Para la cita hacen falta nombre y al menos un apellido, un teléfono de contacto (9 dígitos o más), la matrícula y la marca y modelo del coche. Pídeselos al cliente.";
