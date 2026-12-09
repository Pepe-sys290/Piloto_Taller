/* ============================================================
   DATOS DEL TALLER — edita SOLO este archivo para cambiar
   contacto, horarios, servicios, equipo, galería y políticas.
   Lo usan la web, el formulario de cita, el asistente (servidor) y el panel.
   TODO: todos los datos son FICTICIOS de ejemplo.
   ============================================================ */
window.SITE = {
  name: "Vulcano",
  fullName: "Talleres Vulcano",
  tagline: { es: "Taller mecánico multimarca en Valencia", en: "Multi-brand car workshop in Valencia" },
  kind: "Taller mecánico multimarca",
  priceRange: "€€",
  phone: "+34 962 000 000",            // TODO: teléfono real
  phoneDisplay: "962 00 00 00",
  whatsapp: "34622000000",             // TODO: número del asistente, sin + ni espacios
  whatsappDisplay: "+34 622 00 00 00",
  email: "citas@talleresvulcano.example", // TODO
  address: { street: "Carrer d'Emili Baró, 52", postalCode: "46020", city: "Valencia", region: "Comunitat Valenciana", country: "ES", area: "Benimaclet" },
  geo: { lat: 39.4862, lng: -0.3591 },
  mapQuery: "Carrer d'Emili Baró 52, 46020 Valencia",
  url: "https://www.talleresvulcano.example",  // TODO: dominio real
  since: 1998,
  social: { instagram: "https://instagram.com/talleresvulcano", facebook: "https://facebook.com/talleresvulcano", youtube: "https://youtube.com/@talleresvulcano" },
  // dias: 0 = domingo ... 6 = sábado. slots vacío = cerrado. Dos franjas = horario partido.
  hours: [
    { days: { es: "Lunes – Viernes", en: "Monday – Friday" }, dias: [1, 2, 3, 4, 5], slots: ["08:00–14:00", "15:30–19:30"] },
    { days: { es: "Sábado", en: "Saturday" }, dias: [6], slots: ["09:00–13:30"] },
    { days: { es: "Domingo", en: "Sunday" }, dias: [0], slots: [] }
  ],
  // Garantías y ventajas (portada)
  perks: [
    { t: { es: "Presupuesto cerrado", en: "Fixed quote" }, d: { es: "Antes de tocar nada te decimos el precio. Si aparece algo más, te llamamos.", en: "We tell you the price before touching anything. If something else comes up, we call you." }, i: "doc" },
    { t: { es: "Garantía de 12 meses", en: "12-month warranty" }, d: { es: "En piezas y mano de obra, o 20.000 km.", en: "On parts and labour, or 20,000 km." }, i: "shield" },
    { t: { es: "Mantiene tu garantía de fábrica", en: "Keeps your factory warranty" }, d: { es: "Revisiones según el plan del fabricante, con piezas homologadas y sello en el libro.", en: "Services follow the manufacturer's plan, with approved parts and a stamped service book." }, i: "badge" },
    { t: { es: "Coche de sustitución", en: "Courtesy car" }, d: { es: "En reparaciones de más de un día, según disponibilidad.", en: "For repairs over one day, subject to availability." }, i: "car" }
  ],
  brands: ["Seat", "Volkswagen", "Renault", "Peugeot", "Citroën", "Toyota", "Kia", "Hyundai", "Ford", "Opel", "Dacia", "Nissan", "BMW", "Mercedes-Benz", "Audi", "Skoda", "Fiat", "Mazda"],
  // Políticas: las usan el asistente (para responder) y las preguntas frecuentes de la web
  policies: [
    { q: { es: "¿Pierdo la garantía del fabricante si hago la revisión aquí?", en: "Do I lose the factory warranty if I service my car here?" },
      a: { es: "No. La normativa europea te permite hacer el mantenimiento en cualquier taller siempre que se siga el plan del fabricante con piezas de calidad equivalente. Te sellamos el libro de mantenimiento.", en: "No. EU rules let you service your car at any workshop as long as the manufacturer's plan is followed with equivalent-quality parts. We stamp your service book." } },
    { q: { es: "¿Cuánto tarda la reparación? ¿Puedo esperar?", en: "How long does it take? Can I wait?" },
      a: { es: "Cada servicio indica su duración. Los de hasta una hora (aceite, pre-ITV, pinchazos…) puedes esperarlos en nuestra sala con wifi y café. Para trabajos más largos, déjanos el coche por la mañana y te avisamos por WhatsApp cuando esté listo.", en: "Each service shows its duration. Jobs up to an hour (oil, pre-MOT, punctures…) you can wait for in our lounge with wifi and coffee. For longer jobs, drop the car off in the morning and we'll WhatsApp you when it's ready." } },
    { q: { es: "¿Los precios incluyen las piezas?", en: "Do prices include parts?" },
      a: { es: "Los servicios con precio cerrado (cambio de aceite, pre-ITV, montaje de neumáticos…) indican qué incluyen. En los que pone «desde» el precio depende del modelo: te damos presupuesto cerrado con la matrícula antes de empezar.", en: "Fixed-price services (oil change, pre-MOT, tyre fitting…) state what's included. 'From' prices depend on the model: we give you a fixed quote from your plate number before starting." } },
    { q: { es: "¿Puedo cancelar o cambiar la cita?", en: "Can I cancel or change my appointment?" },
      a: { es: "Sí, sin coste. Por el asistente, por WhatsApp o llamando. Te pedimos que avises con antelación para dar el hueco a otro cliente.", en: "Yes, free of charge, via the assistant, WhatsApp or by phone. Please let us know in advance so we can offer the slot to someone else." } },
    { q: { es: "¿Trabajáis con híbridos y eléctricos?", en: "Do you work on hybrids and EVs?" },
      a: { es: "Sí. Rubén es técnico certificado en alta tensión y tenemos equipos de diagnosis para la mayoría de marcas.", en: "Yes. Rubén is a certified high-voltage technician and we have diagnostic equipment for most brands." } },
    { q: { es: "¿Gestionáis el seguro en chapa y pintura?", en: "Do you handle insurance claims for bodywork?" },
      a: { es: "Sí, trabajamos con las principales aseguradoras y nos encargamos del peritaje. Pide primero el presupuesto gratuito.", en: "Yes, we work with the main insurers and handle the assessment. Ask for a free quote first." } },
    { q: { es: "¿Cómo puedo pagar?", en: "How can I pay?" },
      a: { es: "Tarjeta, Bizum, transferencia o efectivo. Para reparaciones de más de 300 € ofrecemos pago en 3 meses sin intereses.", en: "Card, Bizum, bank transfer or cash. For repairs over €300 we offer 3 interest-free monthly payments." } }
  ]
};

/* Etiquetas de los servicios (se muestran en la lista de precios y sirven de filtro) */
window.TAGS = {
  espera:     { es: "Puedes esperarlo", en: "Wait while we work", i: "☕" },
  garantia:   { es: "Mantiene la garantía", en: "Keeps the warranty", i: "✓" },
  piezas:     { es: "Piezas aparte", en: "Parts not included", i: "⚙" },
  presupuesto:{ es: "Presupuesto previo", en: "Quote first", i: "✎" },
  eco:        { es: "Híbridos y eléctricos", en: "Hybrids & EVs", i: "⚡" }
};

/* EQUIPO. id: identificador fijo (lo usan el panel y el asistente) · cats: categorías de servicios que hace
   (sin cats = no recibe citas, p. ej. recepción) · img: foto · libre: días que no trabaja (0 = domingo … 6 = sábado)
   TODO: nombres, fotos y especialidades reales */
window.TEAM = [
  { id: "javier", name: "Javier Ortolà", role: { es: "Jefe de taller", en: "Workshop manager" }, img: "1599256621730-535171e28e50",
    bio: { es: "25 años de oficio. Motor, distribución, embragues y lo que nadie más sabe arreglar.", en: "25 years in the trade. Engines, timing belts, clutches and whatever nobody else can fix." },
    cats: ["mantenimiento", "frenos", "motor", "diagnosis"], libre: [] },
  { id: "ruben", name: "Rubén Sáez", role: { es: "Electromecánico · híbridos y eléctricos", en: "Auto electrician · hybrids & EVs" }, img: "1500648767791-00dcc994a43e",
    bio: { es: "Diagnosis electrónica, aire acondicionado y alta tensión certificada.", en: "Electronic diagnostics, air conditioning and certified high voltage." },
    cats: ["diagnosis", "mantenimiento"], libre: [6] },
  { id: "andrea", name: "Andrea Vila", role: { es: "Técnica de neumáticos y frenos", en: "Tyre & brake technician" }, img: "1567532939604-b6b5b0db2604",
    bio: { es: "Neumáticos, alineación, frenos y suspensión. Rápida y meticulosa.", en: "Tyres, alignment, brakes and suspension. Fast and meticulous." },
    cats: ["neumaticos", "frenos", "mantenimiento"], libre: [] },
  { id: "toni", name: "Toni Climent", role: { es: "Chapista y pintor", en: "Body & paint specialist" }, img: "1472099645785-5658abf4ff4e",
    bio: { es: "Chapa, pintura y faros como nuevos. Trato directo con tu aseguradora.", en: "Bodywork, paint and headlights like new. Deals directly with your insurer." },
    cats: ["chapa"], libre: [6] },
  { id: "lola", name: "Lola Ferrer", role: { es: "Asesora de servicio", en: "Service advisor" }, img: "1573496359142-b8d87734a5a2",
    bio: { es: "Te recibe, te explica el presupuesto y te avisa cuando el coche está listo.", en: "Welcomes you, explains your quote and lets you know when your car is ready." },
    cats: [], libre: [] }
];

// Imágenes de ejemplo (Unsplash). Acepta un id de Unsplash o una ruta propia (p. ej. "img/taller.webp")
window.IMG = (id, w) => /[\/.]/.test(id) ? id : `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&q=75&w=${w || 1200}`;
window.HERO_IMG = "1625047509168-a7026f36de04";
window.STUDIO_IMG = "1530046339160-ce3e530c7d2f";
window.GALLERY = [
  { id: "1530046339160-ce3e530c7d2f", alt: { es: "El taller por dentro", en: "Inside the workshop" }, tall: true },
  { id: "1504222490345-c075b6008014", alt: { es: "Revisión del motor", en: "Engine check" } },
  { id: "1613214149922-f1809c99b414", alt: { es: "Cambio de ruedas", en: "Wheel change" } },
  { id: "1615906655593-ad0386982a0f", alt: { es: "Mantenimiento", en: "Maintenance" }, tall: true },
  { id: "1619642751034-765dfdf7c58e", alt: { es: "Trabajo de precisión", en: "Precision work" } },
  { id: "1578844251758-2f71da64c96f", alt: { es: "Neumáticos en stock", en: "Tyres in stock" } },
  { id: "1487754180451-c456f719a1fc", alt: { es: "Bajo el elevador", en: "Under the lift" }, tall: true },
  { id: "1558618666-fcd25c85cd64", alt: { es: "Herramienta especializada", en: "Specialist tools" } }
];

window.REVIEWS = [  // TODO: sustituir por reseñas reales (con permiso/cita de la fuente)
  { text: { es: "Ejemplo de reseña: me dieron el presupuesto por WhatsApp antes de empezar y no se movió ni un euro.", en: "Sample review: they sent the quote on WhatsApp before starting and it didn't change by a single euro." }, who: "Cliente de ejemplo", car: "Seat León 2018", stars: 5 },
  { text: { es: "Ejemplo de reseña: pedí cita por la web un domingo por la noche y el lunes a las 8 ya estaban con mi coche.", en: "Sample review: booked online on a Sunday night and by 8 am Monday they were on my car." }, who: "Clienta de ejemplo", car: "Toyota C-HR híbrido", stars: 5 },
  { text: { es: "Ejemplo de reseña: la revisión oficial a mitad de precio que en el concesionario y con el libro sellado.", en: "Sample review: the official service at half the dealer's price, with the book stamped." }, who: "Cliente de ejemplo", car: "Volkswagen Golf 2021", stars: 5 }
];

/* SERVICIOS.
   id: identificador fijo (lo usan el asistente, el formulario y el panel; no lo cambies si ya hay citas)
   p: precio en € · desde: true si el precio es "desde" (depende del modelo) · min: tiempo de taller en minutos (bloquea al mecánico)
   tags: claves de TAGS · img: foto · star: destacado
   consulta: true → no se confirma al momento: queda como solicitud de presupuesto y el taller llama
   reservable: false → no se reserva
   Cada categoría: id, title, intro, img, icon. TODO: precios y duraciones reales. */
window.SERVICES = [
  { id: "mantenimiento", icon: "oil", title: { es: "Mantenimiento", en: "Maintenance" }, img: "1486262715619-67b85e0b08d3",
    intro: { es: "Lo que tu coche necesita para no darte sustos. Revisiones según el plan del fabricante, sin perder la garantía.", en: "What your car needs to avoid surprises. Services follow the manufacturer's plan, keeping your warranty." }, items: [
    { id: "aceite", n: { es: "Cambio de aceite y filtro", en: "Oil & filter change" }, d: { es: "Aceite homologado para tu motor (hasta 5 l), filtro de aceite y revisión de niveles.", en: "Engine-approved oil (up to 5 l), oil filter and fluid level check." }, p: 79, desde: true, min: 45, tags: ["espera", "garantia"], img: "1625047509248-ec889cbff17f", star: true },
    { id: "revision-oficial", n: { es: "Revisión oficial", en: "Manufacturer service" }, d: { es: "Según el plan de tu marca: aceite, filtros, 40 puntos de control y sello en el libro.", en: "Following your brand's plan: oil, filters, 40-point check and stamped service book." }, p: 149, desde: true, min: 120, tags: ["garantia", "eco"], img: "1615906655593-ad0386982a0f", star: true },
    { id: "pre-itv", n: { es: "Pre-ITV", en: "Pre-MOT check" }, d: { es: "Revisamos todo lo que mira la ITV y te decimos qué falla antes de ir.", en: "We check everything the MOT looks at and tell you what fails before you go." }, p: 39, min: 45, tags: ["espera"], star: true },
    { id: "revision-viaje", n: { es: "Revisión antes de viajar", en: "Pre-trip check" }, d: { es: "25 puntos: neumáticos, frenos, luces, niveles y batería.", en: "25 points: tyres, brakes, lights, fluids and battery." }, p: 0, min: 30, tags: ["espera"] },
    { id: "bateria", n: { es: "Cambio de batería", en: "Battery replacement" }, d: { es: "Diagnóstico de carga, batería nueva con 2 años de garantía y reciclaje de la antigua.", en: "Charge test, new battery with 2-year warranty and recycling of the old one." }, p: 95, desde: true, min: 30, tags: ["espera"] },
    { id: "filtro-habitaculo", n: { es: "Filtro de habitáculo", en: "Cabin filter" }, d: { es: "Aire limpio dentro del coche. Recomendado cada año.", en: "Clean air inside the car. Recommended every year." }, p: 29, min: 20, tags: ["espera"] }
  ]},
  { id: "frenos", icon: "brake", title: { es: "Frenos y suspensión", en: "Brakes & suspension" }, img: "1613214149922-f1809c99b414",
    intro: { es: "Lo más importante para tu seguridad. Revisión de frenos gratuita en cualquier visita.", en: "The most important thing for your safety. Free brake check on any visit." }, items: [
    { id: "pastillas", n: { es: "Pastillas de freno (eje)", en: "Brake pads (one axle)" }, d: { es: "Pastillas de primera marca y comprobación de discos.", en: "Premium-brand pads and disc check." }, p: 89, desde: true, min: 60, tags: ["espera"], img: "1613214149922-f1809c99b414", star: true },
    { id: "discos-pastillas", n: { es: "Discos y pastillas (eje)", en: "Discs & pads (one axle)" }, d: { es: "Cambio completo del eje y prueba en carretera.", en: "Full axle replacement and road test." }, p: 189, desde: true, min: 120, tags: [] },
    { id: "liquido-frenos", n: { es: "Cambio de líquido de frenos", en: "Brake fluid change" }, d: { es: "Recomendado cada 2 años.", en: "Recommended every 2 years." }, p: 45, min: 40, tags: ["espera"] },
    { id: "amortiguadores", n: { es: "Amortiguadores (eje)", en: "Shock absorbers (one axle)" }, d: { es: "Incluye alineación de dirección.", en: "Includes wheel alignment." }, p: 220, desde: true, min: 150, tags: [] }
  ]},
  { id: "neumaticos", icon: "tyre", title: { es: "Neumáticos", en: "Tyres" }, img: "1578844251758-2f71da64c96f",
    intro: { es: "Más de 300 medidas en stock y todas las marcas. Te decimos el precio del neumático con tu medida.", en: "Over 300 sizes in stock and every brand. We quote the tyre for your size." }, items: [
    { id: "montaje-4", n: { es: "Montaje y equilibrado (4 ruedas)", en: "Fitting & balancing (4 wheels)" }, d: { es: "Mano de obra, válvulas y reciclaje. Neumáticos según medida.", en: "Labour, valves and recycling. Tyres priced by size." }, p: 40, min: 45, tags: ["espera", "piezas"], img: "1578844251758-2f71da64c96f", star: true },
    { id: "alineacion", n: { es: "Alineación de dirección", en: "Wheel alignment" }, d: { es: "Alineador 3D. Evita el desgaste irregular.", en: "3D aligner. Prevents uneven wear." }, p: 45, min: 45, tags: ["espera"] },
    { id: "pinchazo", n: { es: "Reparación de pinchazo", en: "Puncture repair" }, d: { es: "Reparación homologada desde dentro del neumático.", en: "Approved repair from inside the tyre." }, p: 18, min: 30, tags: ["espera"] },
    { id: "cambio-ruedas", n: { es: "Cambio de ruedas de temporada", en: "Seasonal wheel swap" }, d: { es: "Cambio de juego completo y presión de inflado.", en: "Full set swap and pressure check." }, p: 35, min: 30, tags: ["espera"] }
  ]},
  { id: "diagnosis", icon: "chip", title: { es: "Diagnosis y electricidad", en: "Diagnostics & electrics" }, img: "1449965408869-eaa3f722e40d",
    intro: { es: "¿Se ha encendido un testigo? Lo leemos con equipos de diagnosis para la mayoría de marcas, también híbridos y eléctricos.", en: "Warning light on? We read it with diagnostic tools for most brands, including hybrids and EVs." }, items: [
    { id: "diagnosis", n: { es: "Diagnosis electrónica", en: "Electronic diagnostics" }, d: { es: "Lectura de averías, explicación clara y presupuesto. Se descuenta si reparas aquí.", en: "Fault reading, clear explanation and quote. Deducted if you repair with us." }, p: 45, min: 45, tags: ["espera", "eco"], img: "1449965408869-eaa3f722e40d", star: true },
    { id: "aire-acondicionado", n: { es: "Carga de aire acondicionado", en: "A/C recharge" }, d: { es: "Control de fugas, vacío y recarga de gas.", en: "Leak test, vacuum and gas recharge." }, p: 69, desde: true, min: 60, tags: ["espera"] },
    { id: "electricidad", n: { es: "Revisión eléctrica y luces", en: "Electrical & lights check" }, d: { es: "Luces, alternador, motor de arranque y cableado.", en: "Lights, alternator, starter motor and wiring." }, p: 35, desde: true, min: 45, tags: ["espera"] },
    { id: "hibrido", n: { es: "Revisión de sistema híbrido o eléctrico", en: "Hybrid / EV system check" }, d: { es: "Batería de alta tensión, refrigeración y software.", en: "High-voltage battery, cooling and software." }, p: 89, min: 90, tags: ["eco", "garantia"] }
  ]},
  { id: "motor", icon: "engine", title: { es: "Mecánica y motor", en: "Mechanics & engine" }, img: "1619642751034-765dfdf7c58e",
    intro: { es: "Reparaciones de más calado. Primero valoramos el coche y te damos presupuesto cerrado; si aceptas, te damos día.", en: "Bigger repairs. We assess the car first and give you a fixed quote; if you accept, we book the day." }, items: [
    { id: "distribucion", n: { es: "Kit de distribución", en: "Timing belt kit" }, d: { es: "Correa, tensores y bomba de agua. Clave para no romper el motor.", en: "Belt, tensioners and water pump. Key to protecting your engine." }, p: 390, desde: true, min: 240, tags: ["presupuesto", "garantia"], img: "1504222490345-c075b6008014", consulta: true },
    { id: "embrague", n: { es: "Embrague", en: "Clutch" }, d: { es: "Kit de embrague y, si hace falta, volante motor.", en: "Clutch kit and, if needed, flywheel." }, p: 490, desde: true, min: 300, tags: ["presupuesto"], consulta: true },
    { id: "escape", n: { es: "Escape y catalizador", en: "Exhaust & catalytic converter" }, d: { es: "Silenciosos, catalizador y sonda lambda.", en: "Silencers, catalytic converter and lambda sensor." }, p: 120, desde: true, min: 90, tags: ["piezas"] },
    { id: "valoracion", n: { es: "Valoración de avería", en: "Fault assessment" }, d: { es: "Ruido raro, vibraciones, pérdidas… Lo miramos y te damos presupuesto.", en: "Strange noise, vibrations, leaks… We take a look and quote." }, p: 0, min: 30, tags: ["presupuesto"] }
  ]},
  { id: "chapa", icon: "paint", title: { es: "Chapa y pintura", en: "Body & paint" }, img: "1507136566006-cfc505b114fc",
    intro: { es: "Golpes, arañazos y faros opacos. Presupuesto gratuito y gestión directa con tu aseguradora.", en: "Dents, scratches and dull headlights. Free quote and direct handling with your insurer." }, items: [
    { id: "presupuesto-chapa", n: { es: "Presupuesto de chapa y pintura", en: "Body & paint quote" }, d: { es: "Valoramos el daño en 20 minutos y te damos precio y plazo.", en: "We assess the damage in 20 minutes and give you price and timing." }, p: 0, min: 20, tags: ["presupuesto"], star: true, img: "1507136566006-cfc505b114fc" },
    { id: "pulido-faros", n: { es: "Pulido de faros", en: "Headlight restoration" }, d: { es: "Faros transparentes y con más luz. Protección UV.", en: "Clear, brighter headlights. UV protection." }, p: 49, min: 60, tags: ["espera"] },
    { id: "reparacion-chapa", n: { es: "Reparación de chapa y pintura", en: "Body & paint repair" }, d: { es: "Tras el presupuesto. Coche de sustitución según disponibilidad.", en: "After the quote. Courtesy car subject to availability." }, p: 150, desde: true, min: 240, tags: ["presupuesto"], consulta: true }
  ]}
];
