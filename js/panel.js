/* Panel del taller: agenda por mecánico, coches del día, citas manuales, equipo y ajustes. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var toMin = function (t) { var p = t.split(":"); return +p[0] * 60 + +p[1]; };
  var toHHMM = function (m) { m = ((m % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
  var addDays = function (f, n) { var d = new Date(f + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  var dayName = function (f, opt) { return new Date(f + "T12:00:00Z").toLocaleDateString("es-ES", Object.assign({ timeZone: "UTC" }, opt)); };
  var weekday = function (f) { return new Date(f + "T12:00:00Z").getUTCDay(); };
  var money = function (n) { return n.toLocaleString("es-ES", { maximumFractionDigits: 2 }) + " €"; };
  var dur = function (m) { var h = Math.floor(m / 60), r = m % 60; return h ? h + " h" + (r ? " " + String(r).padStart(2, "0") : "") : m + " min"; };
  var plate = function (p) { var x = String(p || ""); var m = x.match(/^(\d{4})([A-Z]{3})$/); return m ? m[1] + " " + m[2] : x; };

  // Catálogo de servicios (de web/js/data.js)
  var CATS = window.SERVICES, SVC = {}, SITE = window.SITE;
  CATS.forEach(function (c) { c.items.forEach(function (i) { SVC[i.id] = Object.assign({ cat: c.id }, i); }); });
  var catTitle = function (id) { var c = CATS.find(function (x) { return x.id === id; }); return c ? c.title.es : id; };
  var svcNames = function (ids) { return ids.map(function (id) { return SVC[id] ? SVC[id].n.es : id; }).join(" + "); };
  var DAYS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"], DAYS_L = ["domingos", "lunes", "martes", "miércoles", "jueves", "viernes", "sábados"];

  var ACTIVE = ["confirmada", "en_taller", "pendiente"], DONE = ["listo", "entregado"];
  var ESTADO = { confirmada: "Confirmada", pendiente: "Presupuesto", en_taller: "En taller", listo: "Listo", entregado: "Entregado", cancelada: "Cancelada", no_presentado: "No vino" };
  var ALERT = /no frena|humo|quemad|testigo rojo|temperatura|aceite rojo|urgente|peligro|seguro|siniestro|parte|grúa|grua/i;
  var CANAL = { whatsapp: "💬 WhatsApp", telefono: "📞 Teléfono", web: "🤖 Asistente web", formulario: "📝 Formulario web" };
  var canalTag = function (r) { return r.origen === "manual" ? '<span class="tag">✍️ Manual</span>' : '<span class="tag ' + (r.canal === "formulario" ? "form" : "agente") + '">' + (CANAL[r.canal] || "🤖 Asistente") + "</span>"; };

  var pin = sessionStorage.getItem("panelPin") || "";
  var st = { tab: "agenda", fecha: null, data: null, seen: null, dayCache: {} };

  /* ---------- API ---------- */
  function api(method, url, body) {
    return fetch(url, { method: method, headers: { "Content-Type": "application/json", "X-Panel-Pin": pin }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (r.status === 401) { logout(); throw j; }
          if (!r.ok) { j.status = r.status; throw j; }
          return j;
        });
      });
  }
  function toast(msg, cls) {
    var t = document.createElement("div"); t.className = "toast " + (cls || ""); t.textContent = msg;
    $("#toasts").appendChild(t); setTimeout(function () { t.remove(); }, 6000);
  }

  /* ---------- Acceso ---------- */
  function logout() { pin = ""; sessionStorage.removeItem("panelPin"); $("#app").hidden = true; $("#login").hidden = false; }
  $("#loginForm").addEventListener("submit", function (e) {
    e.preventDefault(); pin = e.target.pin.value.trim();
    api("POST", "/api/panel/login").then(function () { sessionStorage.setItem("panelPin", pin); start(); })
      .catch(function (x) { var el = $("#loginErr"); el.textContent = (x && x.error) || "PIN incorrecto."; el.hidden = false; });
  });
  function start() { $("#login").hidden = true; $("#app").hidden = false; load(); }

  /* ---------- Carga y refresco ---------- */
  function load(silent) {
    return api("GET", "/api/panel/estado" + (st.fecha ? "?fecha=" + st.fecha : "")).then(function (d) {
      notifyChanges(d, silent);
      st.data = d; st.fecha = d.fecha; st.dayCache[d.fecha] = d.citas;
      $("#live").classList.remove("off");
      render();
    }).catch(function (e) { if (e && e.status !== 401) $("#live").classList.add("off"); });
  }
  // Avisos de citas nuevas o cambiadas por el asistente o el formulario desde el último refresco
  function notifyChanges(d, silent) {
    var prev = st.seen; st.seen = {}; st.fresh = {};
    d.recientes.forEach(function (r) { st.seen[r.id] = r.actualizada; });
    if (!prev || silent) return;
    d.recientes.forEach(function (r) {
      if (prev[r.id] === r.actualizada || r.origen === "manual") return;
      st.fresh[r.id] = 1;
      var cuando = dayName(r.fecha, { weekday: "short", day: "numeric", month: "short" }) + " " + r.hora;
      var txt = !(r.id in prev) && r.creada === r.actualizada
        ? (r.estado === "pendiente" ? "Presupuesto solicitado" : "Nueva cita") + " (" + (CANAL[r.canal] || "online") + "): " + plate(r.matricula) + " · " + r.vehiculo + " · " + svcNames(r.servicios) + " · " + cuando
        : (r.estado === "cancelada" ? "Cita cancelada por el cliente: " : "Cita cambiada por el cliente: ") + plate(r.matricula) + " · " + r.nombre + " · " + cuando;
      toast(txt, r.canal === "formulario" ? "form" : "agent");
    });
  }
  setInterval(function () { if (pin && !$("#app").hidden && !$("#resDlg").open && !document.hidden) load(); }, 8000);

  /* ---------- Pestañas ---------- */
  $$(".tabs button").forEach(function (b) {
    b.onclick = function () {
      st.tab = b.dataset.tab;
      $$(".tabs button").forEach(function (x) { x.setAttribute("aria-selected", x === b); });
      $$(".tab-panel").forEach(function (p) { p.hidden = p.id !== "tab-" + st.tab; });
      render();
    };
  });
  function render() { if (!st.data) return; renderAgenda(); renderStaff(); renderSettings(); }

  /* ---------- Agenda ---------- */
  $("#dayPick").onchange = function (e) { if (e.target.value) { st.fecha = e.target.value; load(true); } };
  $("#prevDay").onclick = function () { st.fecha = addDays(st.fecha, -1); load(true); };
  $("#nextDay").onclick = function () { st.fecha = addDays(st.fecha, 1); load(true); };
  $("#todayBtn").onclick = function () { st.fecha = st.data.hoy; load(true); };
  $("#q").oninput = renderList; $("#showCancelled").onchange = renderList; $("#staffFilter").onchange = renderList;

  function staff(id) { return st.data.profesionales.find(function (x) { return x.id === id; }); }
  function sName(id) { var p = staff(id); return p ? p.nombre : "Sin asignar"; }
  var isMech = function (p) { return p.cats && p.cats.length > 0; };
  function openMinutes(d) { return d.franjas.reduce(function (s, w) { var p = w.split(/[–-]/), a = toMin(p[0].trim()), b = toMin(p[1].trim()); return s + (b > a ? b - a : b + 1440 - a); }, 0); }
  function working(d) { var wd = weekday(d.fecha); return d.profesionales.filter(function (p) { return p.activo && isMech(p) && p.libre.indexOf(wd) < 0; }); }

  function renderAgenda() {
    var d = st.data;
    $("#dayPick").value = d.fecha;
    $("#dayTitle").textContent = dayName(d.fecha, { weekday: "long", day: "numeric", month: "long" }) + (d.fecha === d.hoy ? " · hoy" : "") + (d.franjas.length ? "" : " · cerrado");
    $("#week").innerHTML = d.proximos.map(function (p) {
      return '<button type="button" data-f="' + p.fecha + '"' + (p.fecha === d.fecha ? ' aria-current="true"' : "") + ' class="' + (p.cerrado ? "closed" : "") + (p.fecha < d.hoy ? " past" : "") + (p.fecha === d.hoy ? " today" : "") + '"><b>' +
        esc(dayName(p.fecha, { weekday: "short", day: "numeric" }) + (p.fecha === d.hoy ? " · hoy" : "")) + "</b><span>" + (p.cerrado ? "Cerrado" : p.citas + " coches · " + money(p.importe)) + "</span></button>";
    }).join("");
    $$("#week button").forEach(function (b) { b.onclick = function () { st.fecha = b.dataset.f; load(true); }; });

    var live = d.citas.filter(function (r) { return (ACTIVE.indexOf(r.estado) > -1 || DONE.indexOf(r.estado) > -1) && r.estado !== "pendiente"; });
    var booked = live.filter(function (r) { return r.profesional; }).reduce(function (s, r) { return s + r.duracion; }, 0);
    var cap = working(d).length * openMinutes(d), occ = cap ? Math.round(booked / cap * 100) : 0;
    var importe = live.reduce(function (s, r) { return s + r.precio; }, 0);
    var online = live.filter(function (r) { return r.origen !== "manual"; }).length;
    var listos = d.citas.filter(function (r) { return r.estado === "listo"; }).length, enTaller = d.citas.filter(function (r) { return r.estado === "en_taller"; }).length;
    $("#kpis").innerHTML =
      kpi("Coches del día", live.length, enTaller + " en taller · " + listos + " listos para recoger") +
      kpi("Facturación prevista", money(importe), "mano de obra y servicios de lista") +
      kpi("Ocupación del taller", occ + "%", dur(booked) + " de " + dur(cap) + " de mecánico", occ) +
      kpi("Citas online", live.length ? Math.round(online / live.length * 100) + "%" : "—", online + " de " + live.length + " (formulario y asistente)") +
      kpi("Presupuestos pendientes", d.pendientes.length, d.pendientes.length ? "hay que llamar al cliente" : "todo al día");

    var pb = $("#pendingBox");
    if (d.pendientes.length) {
      pb.hidden = false;
      pb.innerHTML = "<h4>📋 " + d.pendientes.length + " presupuesto(s) por confirmar: llamar al cliente</h4><ul>" + d.pendientes.slice(0, 6).map(function (r) {
        return '<li><button type="button" data-id="' + r.id + '"><span class="plate">' + esc(plate(r.matricula)) + "</span> <b>" + esc(r.vehiculo) + "</b> · " + esc(svcNames(r.servicios)) + " · " + esc(r.nombre) + " · 📞 " + esc(r.telefono) +
          " · prefiere " + esc(dayName(r.fecha, { weekday: "short", day: "numeric", month: "short" })) + " " + r.hora + (r.observaciones ? " — " + esc(r.observaciones) : "") + "</button></li>";
      }).join("") + "</ul>";
      $$("button", pb).forEach(function (b) { b.onclick = function () { openRes(d.pendientes.find(function (x) { return x.id === b.dataset.id; })); }; });
    } else pb.hidden = true;

    var sf = $("#staffFilter"), cur = sf.value;
    sf.innerHTML = '<option value="">Todo el taller</option>' + d.profesionales.filter(isMech).map(function (p) { return '<option value="' + p.id + '">' + esc(p.nombre) + "</option>"; }).join("") + '<option value="_none">Sin asignar</option>';
    sf.value = cur;
    renderList(); renderOcc();
  }
  function kpi(label, val, sub, pct) {
    return '<div class="kpi"><span>' + label + "</span><b>" + val + "</b><small>" + esc(sub) + "</small>" + (pct != null ? '<div class="bar"><i style="width:' + Math.min(100, pct) + '%"></i></div>' : "") + "</div>";
  }

  function renderList() {
    var d = st.data; if (!d) return;
    var q = $("#q").value.trim().toLowerCase(), qp = q.toUpperCase().replace(/[^A-Z0-9]/g, ""), showC = $("#showCancelled").checked, sf = $("#staffFilter").value;
    var list = d.citas.filter(function (r) {
      if (!showC && (r.estado === "cancelada" || r.estado === "no_presentado")) return false;
      if (sf && (sf === "_none" ? r.profesional : r.profesional !== sf)) return false;
      if (!q) return true;
      return (qp.length >= 3 && r.matricula.indexOf(qp) > -1) || (r.nombre + " " + r.telefono + " " + r.vehiculo + " " + r.codigo + " " + r.observaciones + " " + svcNames(r.servicios) + " " + sName(r.profesional)).toLowerCase().indexOf(q) > -1;
    });
    if (!list.length) { $("#resList").innerHTML = '<p class="empty">' + (d.franjas.length ? "No hay coches" + (q || sf ? " que coincidan" : " este día") + "." : "El taller cierra este día.") + "</p>"; return; }
    var groups = [["Mañana", function (r) { return toMin(r.hora) < 14 * 60; }], ["Tarde", function (r) { return toMin(r.hora) >= 14 * 60; }]];
    $("#resList").innerHTML = groups.map(function (g) {
      var l = list.filter(g[1]); if (!l.length) return "";
      var sum = l.filter(function (r) { return ["cancelada", "no_presentado", "pendiente"].indexOf(r.estado) < 0; }).reduce(function (s, r) { return s + r.precio; }, 0);
      return '<div class="service"><span>' + g[0] + "</span><span>" + l.length + " coches · " + money(sum) + "</span></div>" + l.map(resRow).join("");
    }).join("");
    $$("#resList .res").forEach(function (el) {
      el.onclick = function (e) {
        var r = d.citas.find(function (x) { return x.id === el.dataset.id; });
        if (e.target.closest("a")) return;
        if (e.target.dataset.quick) { e.stopPropagation(); quickStatus(r, e.target.dataset.quick); } else openRes(r);
      };
    });
  }
  function waReady(r) {
    var tel = String(r.telefono).replace(/\D/g, ""); if (tel.length === 9) tel = "34" + tel;
    return "https://wa.me/" + tel + "?text=" + encodeURIComponent("Hola " + r.nombre.split(" ")[0] + ", le escribimos de " + SITE.fullName + ": su " + r.vehiculo + " (" + plate(r.matricula) + ") ya está listo para recoger. Horario: " + SITE.hours[0].slots.join(" y ") + ". ¡Gracias por su confianza!");
  }
  function resRow(r) {
    var p = staff(r.profesional);
    var quick = r.estado === "confirmada" ? '<button type="button" class="quick" data-quick="en_taller">Recibir coche</button>'
      : r.estado === "en_taller" ? '<button type="button" class="quick go" data-quick="listo">Marcar listo</button>'
      : r.estado === "listo" ? '<a class="quick wa" target="_blank" rel="noopener" href="' + waReady(r) + '">💬 Avisar</a><button type="button" class="quick" data-quick="entregado">Entregar</button>' : "";
    return '<div class="res st-' + r.estado + (st.fresh && st.fresh[r.id] ? " fresh" : "") + '" data-id="' + r.id + '" tabindex="0">' +
      '<div class="time">' + r.hora + "<small>" + toHHMM(toMin(r.hora) + r.duracion) + "</small></div>" +
      '<div><div class="who"><span class="plate">' + esc(plate(r.matricula)) + "</span>" + esc(r.vehiculo) + (r.km ? "<small>" + Number(r.km).toLocaleString("es-ES") + " km</small>" : "") + "</div>" +
      '<div class="line"><span class="svcs">🔧 ' + esc(svcNames(r.servicios)) + "</span></div>" +
      '<div class="line"><span class="who-staff"><i style="background:' + staffColor(r.profesional) + '"></i>' + esc(p ? p.nombre.split(" ")[0] : "Sin asignar") + (r.elegido ? " ★" : "") + "</span><span>⏱ " + dur(r.duracion) + "</span><span>" + (r.desde ? "desde " : "") + money(r.precio) + "</span>" +
      "<span>" + (r.modalidad === "deja" ? "🔑 Deja el coche" : "☕ Espera") + "</span><span>👤 " + esc(r.nombre) + "</span>" + (r.telefono ? "<span>📞 " + esc(r.telefono) + "</span>" : "") + "</div></div>" +
      '<div class="tags"><span class="tag ' + r.estado + '">' + ESTADO[r.estado] + "</span>" + canalTag(r) + quick + "</div>" +
      (r.observaciones ? '<div class="obs' + (ALERT.test(r.observaciones) ? " alg" : "") + '">💬 ' + esc(r.observaciones) + "</div>" : "") +
      (r.notasInternas ? '<div class="obs">📝 ' + esc(r.notasInternas) + "</div>" : "") + "</div>";
  }
  function quickStatus(r, estado) {
    api("PUT", "/api/panel/citas/" + r.id, { estado: estado, forzar: true }).then(function (u) {
      toast(plate(u.matricula) + ": " + ESTADO[estado].toLowerCase() + (estado === "listo" ? " · pulsa «Avisar» para mandar el WhatsApp al cliente" : ""));
      load(true);
    }).catch(function (e) { toast(e.error || "No se pudo cambiar"); });
  }
  $("#resList").addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.classList.contains("res")) e.target.click(); });

  // Color fijo por mecánico (para la lista y la agenda)
  var PALETTE = ["#ff5f1f", "#2f80ed", "#1f9d55", "#9b51e0", "#e2a400", "#eb5757", "#00a3a3"];
  function staffColor(id) { var i = st.data.profesionales.findIndex(function (p) { return p.id === id; }); return i < 0 ? "#b0b7c1" : PALETTE[i % PALETTE.length]; }

  /* Agenda por mecánico: filas = mecánicos, columnas = 30 min (con la pausa de mediodía); cada cita ocupa su tiempo de taller */
  function renderOcc() {
    var d = st.data, box = $("#occ");
    if (!d.franjas.length) { box.innerHTML = '<p class="empty">Cerrado.</p>'; $("#occLegend").innerHTML = ""; return; }
    var cols = [];
    d.franjas.forEach(function (w, i) {
      var p = w.split(/[–-]/), a = toMin(p[0].trim()), b = toMin(p[1].trim()); if (b <= a) b += 1440;
      if (i) cols.push({ gap: true });
      for (var t = a; t < b; t += 30) cols.push({ t: t });
    });
    var wd = weekday(d.fecha), live = d.citas.filter(function (r) { return ACTIVE.indexOf(r.estado) > -1 || DONE.indexOf(r.estado) > -1; });
    var rows = d.profesionales.filter(function (p) { return (p.activo && isMech(p)) || live.some(function (r) { return r.profesional === p.id; }); }).map(function (p) { return { id: p.id, p: p }; });
    if (live.some(function (r) { return !r.profesional && r.estado !== "pendiente"; })) rows.push({ id: null });
    var now = d.fecha === d.hoy ? toMin(d.ahora) : null;
    var html = '<table class="occ" style="table-layout:fixed"><colgroup><col style="width:140px">' + cols.map(function (c) { return '<col style="width:' + (c.gap ? 22 : 42) + 'px">'; }).join("") + "</colgroup><thead><tr><th></th>" +
      cols.map(function (c) { return c.gap ? '<th class="gaph">☕</th>' : "<th>" + (c.t % 60 === 0 ? toHHMM(c.t).replace(":00", "h") : "") + "</th>"; }).join("") + "</tr></thead><tbody>";
    rows.forEach(function (row) {
      var off = row.p && row.p.libre.indexOf(wd) > -1;
      html += '<tr class="' + (off ? "off" : "") + '"><th class="tname"><i style="background:' + staffColor(row.id) + '"></i>' + esc(row.p ? row.p.nombre.split(" ")[0] : "Sin asignar") + (off ? "<small>no trabaja</small>" : row.p ? "<small>" + esc(row.p.rol.split(/[·,]/)[0]) + "</small>" : "") + "</th>";
      cols.forEach(function (c) {
        if (c.gap) { html += '<td class="gap"></td>'; return; }
        var inner = "";
        live.forEach(function (r) {
          var t = toMin(r.hora);
          if (r.profesional !== row.id || (row.id === null && r.estado === "pendiente") || t < c.t || t >= c.t + 30) return;
          var span = r.duracion / 30, offp = (t - c.t) / 30;
          var cls = DONE.indexOf(r.estado) > -1 ? r.estado : r.estado === "en_taller" ? "en_taller" : r.origen !== "manual" ? (r.canal === "formulario" ? "form" : "agente") : "confirmada";
          inner += '<div class="blk ' + cls + '" data-id="' + r.id + '" style="left:calc(' + offp * 100 + '% + 1px);width:calc(' + span * 100 + '% - 3px)" title="' +
            esc(r.hora + "–" + toHHMM(t + r.duracion) + " · " + plate(r.matricula) + " · " + r.vehiculo + " · " + svcNames(r.servicios) + " · " + r.nombre) + '"><b>' + esc(plate(r.matricula)) + "</b> " + esc(svcNames(r.servicios)) + "</div>";
        });
        if (now != null && now >= c.t && now < c.t + 30) inner += '<div class="now" style="left:' + ((now - c.t) / 30 * 100) + '%"></div>';
        html += '<td class="' + (c.t % 60 === 0 ? "hour" : "") + '">' + inner + "</td>";
      });
      html += "</tr>";
    });
    box.innerHTML = html + "</tbody></table>";
    $$(".blk", box).forEach(function (b) { b.onclick = function () { openRes(d.citas.find(function (x) { return x.id === b.dataset.id; })); }; });
    $("#occLegend").innerHTML = '<span class="legend"><span><i class="lg form"></i>Formulario</span><span><i class="lg agente"></i>Asistente</span><span><i class="lg confirmada"></i>Manual</span><span><i class="lg en_taller"></i>En taller</span><span><i class="lg listo"></i>Listo</span><span><i class="lg entregado"></i>Entregado</span></span>';
  }

  /* ---------- Modal de cita ---------- */
  var dlg = $("#resDlg"), F = $("#resForm"), editing = null, sugTimer = null, durTouched = false;
  $$("[data-close]", dlg).forEach(function (b) { b.onclick = function () { dlg.close(); }; });
  dlg.addEventListener("close", function () { load(true); });
  $("#newRes").onclick = function () { openRes(null); };

  $("#svcPick").innerHTML = CATS.map(function (c) {
    var items = c.items.filter(function (i) { return i.reservable !== false; }); if (!items.length) return "";
    return '<div class="svc-col"><span class="zl">' + esc(c.title.es) + "</span>" + items.map(function (i) {
      return '<label><input type="checkbox" value="' + i.id + '"> <span>' + esc(i.n.es) + "</span><small>" + dur(i.min) + " · " + (i.desde ? "desde " : "") + money(i.p) + (i.consulta ? " · presupuesto" : "") + "</small></label>";
    }).join("") + "</div>";
  }).join("");
  function selectedSvc() { return $$("#svcPick input:checked").map(function (i) { return i.value; }); }
  function svcSum(ids) { return ids.reduce(function (a, id) { var s = SVC[id]; a.min += s.min; a.p += s.p; a.desde = a.desde || !!s.desde; return a; }, { min: 0, p: 0, desde: false }); }

  function openRes(r) {
    editing = r || null; durTouched = false;
    var d = st.data;
    F.reset(); $("#resWarn").hidden = true; $("#resErr").hidden = true;
    $("#resTitle").textContent = r ? (plate(r.matricula) + " · " + r.vehiculo) : "Nueva cita";
    $("#resMeta").textContent = r ? (r.origen === "manual" ? "✍️ Creada a mano" : "Pedida por " + (CANAL[r.canal] || "internet")) + " el " + new Date(r.creada).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" }) +
      (r.actualizada !== r.creada ? " · última modificación " + new Date(r.actualizada).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" }) : "") + " · ref. " + r.codigo + (r.elegido ? " · el cliente eligió mecánico ★" : "") : "Cita tomada por teléfono, en el mostrador o por otro canal.";
    $("select[name=profesional]", F).innerHTML = '<option value="auto">Automático (quien esté libre)</option>' + d.profesionales.filter(isMech).map(function (p) { return '<option value="' + p.id + '">' + esc(p.nombre) + (p.activo ? "" : " (inactivo)") + "</option>"; }).join("");
    var v = r || { fecha: d.fecha < d.hoy ? d.hoy : d.fecha, hora: "", servicios: [], duracion: "", nombre: "", telefono: "", email: "", matricula: "", vehiculo: "", km: "", modalidad: "espera", estado: "confirmada", observaciones: "", notasInternas: "", profesional: null };
    ["fecha", "hora", "duracion", "nombre", "telefono", "email", "vehiculo", "estado", "observaciones", "notasInternas"].forEach(function (k) { F.elements[k].value = v[k] == null ? "" : v[k]; });
    F.elements.matricula.value = plate(v.matricula); F.elements.km.value = v.km == null ? "" : v.km;
    $$("input[name=modalidad]", F).forEach(function (i) { i.checked = i.value === (v.modalidad || "espera"); });
    F.elements.profesional.value = r && r.profesional ? r.profesional : "auto";
    $$("#svcPick input").forEach(function (i) { i.checked = v.servicios.indexOf(i.value) > -1; });
    if (r) durTouched = r.duracion !== svcSum(r.servicios).min;
    $("#resDelete").hidden = !r;
    var wa = $("#resWa"); wa.hidden = !(r && r.estado === "listo"); if (r) wa.href = waReady(r);
    dlg.showModal(); $("#timeList").dataset.f = ""; fillTimes();
    refresh();
  }
  function refresh() {
    var ids = selectedSvc(), sum = svcSum(ids);
    if (!durTouched) F.elements.duracion.value = sum.min || "";
    var dm = +F.elements.duracion.value || sum.min;
    $("#svcTotal").innerHTML = ids.length ? "<b>" + ids.length + " trabajo(s)</b> · " + dur(sum.min) + (dm !== sum.min ? " (ajustado a " + dur(dm) + ")" : "") + " · " + (sum.desde ? "desde " : "") + money(sum.p) +
      (F.elements.hora.value && dm ? " · termina a las " + toHHMM(toMin(F.elements.hora.value) + dm) : "") : "Marca uno o varios trabajos.";
    var f = F.elements.fecha.value, h = F.elements.hora.value, sug = $("#suggest");
    if (!f || !h || !ids.length) { sug.textContent = "Indica fecha, hora y trabajos para ver quién está libre."; markStaff(null); return; }
    if (F.elements.estado.value === "pendiente") sug.textContent = "Los presupuestos pendientes se pueden guardar sin mecánico hasta confirmarlos.";
    clearTimeout(sugTimer);
    sugTimer = setTimeout(function () {
      api("POST", "/api/panel/sugerir", { fecha: f, hora: h, servicios: ids, duracion: dm, excluir: editing && editing.id }).then(function (x) {
        markStaff(x.libres);
        if (F.elements.estado.value === "pendiente") return;
        var sel = F.elements.profesional.value;
        sug.textContent = sel === "auto"
          ? (x.asignacion ? "Se asignará a " + x.asignacion.nombre + " (" + h + "–" + x.fin + ")." : "⚠️ Ningún mecánico de esos trabajos está libre a esa hora: elige a alguien a mano o guárdala sin asignar.")
          : (x.libres.indexOf(sel) > -1 ? "✓ " + sName(sel) + " está libre de " + h + " a " + x.fin + "." : "⚠️ " + sName(sel) + " no está libre, no trabaja ese día o no hace esos trabajos.");
      }).catch(function () {});
    }, 250);
  }
  function markStaff(libres) {
    $$("select[name=profesional] option", F).forEach(function (o) {
      if (o.value === "auto") return;
      var p = staff(o.value);
      o.textContent = p.nombre + (p.activo ? "" : " (inactivo)") + (libres ? (libres.indexOf(o.value) > -1 ? " · libre" : " · no disponible") : "");
    });
  }
  ["fecha", "hora", "estado", "profesional"].forEach(function (k) { F.elements[k].addEventListener("change", function () { refresh(); if (k === "fecha") fillTimes(); }); });
  F.elements.duracion.addEventListener("input", function () { durTouched = true; refresh(); });
  F.elements.matricula.addEventListener("input", function (e) { var p = e.target.selectionStart; e.target.value = e.target.value.toUpperCase(); e.target.setSelectionRange(p, p); });
  $("#svcPick").addEventListener("change", function () { durTouched = false; refresh(); });
  function fillTimes() {
    var f = F.elements.fecha.value, tl = $("#timeList"); if (!f || tl.dataset.f === f) return; tl.dataset.f = f;
    api("GET", "/api/panel/estado?fecha=" + f).then(function (x) { st.dayCache[f] = x.citas; tl.innerHTML = x.horas.map(function (h) { return "<option>" + h + "</option>"; }).join(""); });
  }

  F.addEventListener("submit", function (e) { e.preventDefault(); saveRes(false); });
  function saveRes(forzar) {
    var el = F.elements, err = $("#resErr"), ids = selectedSvc();
    var fail = function (m) { err.textContent = m; err.hidden = false; };
    if (!el.fecha.value || !el.hora.value) return fail("Completa fecha y hora.");
    if (!ids.length) return fail("Marca al menos un trabajo.");
    var pl = el.matricula.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (pl.length < 4 || !/\d/.test(pl) || !/[A-Z]/.test(pl)) return fail("Revisa la matrícula.");
    if (el.vehiculo.value.trim().length < 3) return fail("Indica marca y modelo.");
    if (el.nombre.value.trim().split(/\s+/).length < 2) return fail("Pon el nombre y al menos un apellido.");
    if (el.telefono.value.replace(/\D/g, "").length < 9) return fail("El teléfono es obligatorio (9 dígitos o más).");
    err.hidden = true;
    var body = { fecha: el.fecha.value, hora: el.hora.value, servicios: ids, duracion: +el.duracion.value || svcSum(ids).min, nombre: el.nombre.value.trim(), telefono: el.telefono.value.trim(), email: el.email.value.trim(),
      matricula: el.matricula.value, vehiculo: el.vehiculo.value.trim(), km: el.km.value, modalidad: (F.querySelector("input[name=modalidad]:checked") || {}).value || "espera",
      estado: el.estado.value, profesional: el.profesional.value, observaciones: el.observaciones.value.trim(), notasInternas: el.notasInternas.value.trim(), forzar: forzar };
    if (editing && body.profesional === "auto" && editing.profesional && ["fecha", "hora", "duracion"].every(function (k) { return String(body[k]) === String(editing[k]); }) && JSON.stringify(ids) === JSON.stringify(editing.servicios)) body.profesional = editing.profesional;
    var req = editing ? api("PUT", "/api/panel/citas/" + editing.id, body) : api("POST", "/api/panel/citas", body);
    $("#resSave").disabled = true;
    req.then(function (r) {
      toast((editing ? "Cita actualizada: " : "Cita creada: ") + plate(r.matricula) + " · " + r.hora + " · " + sName(r.profesional));
      st.dayCache = {}; st.fecha = r.fecha; dlg.close();
    }).catch(function (x) {
      if (x.status === 409 && x.code) {
        var w = $("#resWarn"); w.hidden = false;
        w.innerHTML = "⚠️ " + esc(x.error) + '<br><button type="button" class="btn sm" id="forceSave">' + (x.code === "sin_profesional" ? "Guardar sin asignar" : "Guardar igualmente") + "</button>";
        $("#forceSave").onclick = function () { w.hidden = true; saveRes(true); };
      } else fail(x.error || "No se pudo guardar.");
    }).then(function () { $("#resSave").disabled = false; });
  }
  $("#resDelete").onclick = function () {
    if (!editing || !confirm("¿Eliminar definitivamente la cita de " + plate(editing.matricula) + "? Si solo quieres anularla, cambia el estado a Cancelada.")) return;
    api("DELETE", "/api/panel/citas/" + editing.id).then(function () { toast("Cita eliminada"); st.dayCache = {}; dlg.close(); }).catch(function (x) { toast(x.error || "No se pudo eliminar"); });
  };

  /* ---------- Equipo ---------- */
  var SF = $("#staffForm");
  $("#catChecks").innerHTML = CATS.map(function (c) { return '<label class="chk"><input type="checkbox" name="cats" value="' + c.id + '"> ' + esc(c.title.es) + "</label>"; }).join("");
  $("#dayChecks").innerHTML = [1, 2, 3, 4, 5, 6, 0].map(function (i) { return '<label class="chk"><input type="checkbox" name="libre" value="' + i + '"> ' + DAYS[i] + "</label>"; }).join("");
  function renderStaff() {
    var d = st.data, act = d.profesionales.filter(function (p) { return p.activo && isMech(p); });
    $("#staffSum").innerHTML = kpi("Mecánicos activos", act.length, d.profesionales.length - act.length ? (d.profesionales.length - act.length) + " más en recepción o inactivos" : "todos activos") +
      CATS.map(function (c) { var n = act.filter(function (p) { return p.cats.indexOf(c.id) > -1; }).length; return kpi(c.title.es, n, n === 1 ? "mecánico lo hace" : "mecánicos lo hacen"); }).join("");
    $("#staffList").innerHTML = d.profesionales.length ? '<div class="tgrid">' + d.profesionales.map(function (p) {
      var hoy = (st.dayCache[d.fecha] || []).filter(function (r) { return r.profesional === p.id && (ACTIVE.indexOf(r.estado) > -1 || DONE.indexOf(r.estado) > -1); }).length;
      return '<div class="tcard' + (p.activo ? "" : " off") + '"><div class="tn"><span><i style="background:' + staffColor(p.id) + '"></i>' + esc(p.nombre) + "</span>" + (p.activo ? "" : '<span class="tag">inactivo</span>') + (isMech(p) ? "" : '<span class="tag">sin citas</span>') + '</div><div class="seats">' + esc(p.rol || "—") +
        (p.libre.length ? " · no trabaja los " + p.libre.map(function (x) { return DAYS_L[x]; }).join(" y ") : "") + (isMech(p) ? " · " + hoy + " coches el " + dayName(d.fecha, { weekday: "short", day: "numeric" }) : "") + "</div>" +
        '<div class="chips">' + p.cats.map(function (c) { return "<span>" + esc(catTitle(c)) + "</span>"; }).join("") + "</div>" +
        '<div class="acts"><button type="button" data-a="edit" data-id="' + p.id + '">Editar</button><button type="button" data-a="toggle" data-id="' + p.id + '">' + (p.activo ? "Desactivar" : "Activar") + '</button><button type="button" class="del" data-a="del" data-id="' + p.id + '">Borrar</button></div></div>';
    }).join("") + "</div>" : '<p class="empty">Aún no hay nadie en el equipo.</p>';
    $$("#staffList button").forEach(function (b) {
      b.onclick = function () {
        var p = staff(b.dataset.id);
        if (b.dataset.a === "edit") editStaff(p);
        else if (b.dataset.a === "toggle") api("PUT", "/api/panel/profesionales/" + p.id, { activo: !p.activo }).then(function () { load(true); });
        else if (confirm("¿Borrar a " + p.nombre + " del equipo?")) api("DELETE", "/api/panel/profesionales/" + p.id).then(function () { toast(p.nombre + " borrado/a"); load(true); }).catch(function (x) { toast(x.error || "No se pudo borrar"); });
      };
    });
  }
  function editStaff(p) {
    SF.reset(); $("#staffErr").hidden = true;
    $("#staffFormTitle").textContent = p ? "Editar a " + p.nombre.split(" ")[0] : "Añadir persona";
    $("#staffCancel").hidden = !p;
    SF.elements.id.value = p ? p.id : "";
    if (p) {
      SF.elements.nombre.value = p.nombre; SF.elements.rol.value = p.rol || ""; SF.elements.activo.checked = p.activo;
      $$("input[name=cats]", SF).forEach(function (i) { i.checked = p.cats.indexOf(i.value) > -1; });
      $$("input[name=libre]", SF).forEach(function (i) { i.checked = p.libre.indexOf(+i.value) > -1; });
      SF.elements.nombre.focus();
    }
  }
  $("#staffCancel").onclick = function () { editStaff(null); };
  SF.addEventListener("submit", function (e) {
    e.preventDefault();
    var body = { nombre: SF.elements.nombre.value, rol: SF.elements.rol.value, activo: SF.elements.activo.checked,
      cats: $$("input[name=cats]:checked", SF).map(function (i) { return i.value; }), libre: $$("input[name=libre]:checked", SF).map(function (i) { return +i.value; }) }, id = SF.elements.id.value;
    (id ? api("PUT", "/api/panel/profesionales/" + id, body) : api("POST", "/api/panel/profesionales", body)).then(function (p) { toast((id ? "Datos guardados: " : "Añadido/a al equipo: ") + p.nombre); editStaff(null); load(true); })
      .catch(function (x) { var er = $("#staffErr"); er.textContent = x.error || "No se pudo guardar"; er.hidden = false; });
  });

  /* ---------- Ajustes ---------- */
  var SETF = $("#settingsForm"), settingsDirty = false;
  SETF.addEventListener("input", function () { settingsDirty = true; });
  function renderSettings() { if (settingsDirty) return; Object.keys(st.data.ajustes).forEach(function (k) { if (SETF.elements[k]) SETF.elements[k].value = st.data.ajustes[k]; }); }
  SETF.addEventListener("submit", function (e) {
    e.preventDefault(); var b = {};
    Object.keys(st.data.ajustes).forEach(function (k) { if (SETF.elements[k]) b[k] = +SETF.elements[k].value; });
    api("PUT", "/api/panel/ajustes", b).then(function () { settingsDirty = false; $("#settingsErr").hidden = true; toast("Ajustes guardados"); load(true); })
      .catch(function (x) { var er = $("#settingsErr"); er.textContent = x.error || "No se pudo guardar"; er.hidden = false; });
  });
  $("#resetDemo").onclick = function () {
    if (!confirm("Se borrarán todas las citas y el equipo actuales y se cargarán los datos de ejemplo. ¿Continuar?")) return;
    api("POST", "/api/panel/reset-demo").then(function () { toast("Datos de demo restablecidos"); st.dayCache = {}; settingsDirty = false; st.fecha = null; load(true); });
  };

  /* ---------- Inicio ---------- */
  if (pin) api("POST", "/api/panel/login").then(start).catch(logout); else logout();
})();
