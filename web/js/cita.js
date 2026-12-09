/* Formulario de cita por pasos (sin IA): servicio → día y hora con huecos reales → datos y coche → confirmación.
   Habla con /api/dias, /api/disponibilidad y /api/citas. También gestiona las pestañas Formulario / Asistente.
   Expone window.VForm.preselect(ids), window.VForm.preferMechanic(id) y window.VTabs.show("form" | "chat"). */
(function () {
  "use strict";
  var SB = window.SB, $ = SB.$, $$ = SB.$$, L = SB.L, esc = SB.esc, tr = SB.tr, I = window.ICON, CATS = window.SERVICES, TEAM = window.TEAM, S = window.SITE;
  var W = $("#wizard"); if (!W) return;

  /* ---------- Pestañas Formulario / Asistente ---------- */
  var tabs = { form: $("#tabForm"), chat: $("#tabChat") }, panes = { form: $("#paneForm"), chat: $("#paneChat") };
  function showTab(k) {
    Object.keys(tabs).forEach(function (x) { tabs[x].setAttribute("aria-selected", x === k); panes[x].hidden = x !== k; });
    if (k === "chat") setTimeout(function () { var i = $("#chatInput"); if (i) i.focus({ preventScroll: true }); }, 50);
  }
  tabs.form.onclick = function () { showTab("form"); };
  tabs.chat.onclick = function () { showTab("chat"); };
  window.VTabs = { show: showTab };

  /* ---------- Estado ---------- */
  var st = { step: 1, ids: [], fecha: null, hora: null, prefer: "auto", info: null, open: {}, cita: null };
  var svcSum = function (ids) { return ids.reduce(function (a, id) { var s = SB.svc(id); a.min += s.min; a.p += s.p; a.desde = a.desde || !!s.desde; a.consulta = a.consulta || !!s.consulta; a.cats[s.cat] = 1; return a; }, { min: 0, p: 0, desde: false, consulta: false, cats: {} }); };
  var money = function (sum) { return sum.p === 0 ? tr("Gratis", "Free") : (sum.desde ? tr("desde ", "from ") : "") + SB.money(sum.p); };
  var fmtDay = function (f, opt) { return new Date(f + "T12:00:00").toLocaleDateString(SB.lang === "en" ? "en-GB" : "es-ES", opt); };
  var isConsulta = function () { return svcSum(st.ids).consulta || svcSum(st.ids).min > 240; };

  function goStep(n, scroll) {
    st.step = n;
    $$(".wz-pane", W).forEach(function (p) { p.hidden = +p.dataset.step !== n; });
    $$("#wzSteps li").forEach(function (li, i) { li.className = i + 1 < n ? "done" : i + 1 === n ? "cur" : ""; });
    if (scroll !== false) { var top = $("#bookPanel").getBoundingClientRect().top; if (top < 0 || top > window.innerHeight * .6) $("#bookPanel").scrollIntoView({ behavior: "smooth", block: "start" }); }
  }
  $$("[data-back]", W).forEach(function (b) { b.onclick = function () { goStep(st.step - 1); }; });

  /* ---------- Paso 1: servicios ---------- */
  function renderPicker() {
    $("#svcPicker").innerHTML = CATS.map(function (c) {
      var items = c.items.filter(function (i) { return i.reservable !== false; }); if (!items.length) return "";
      var n = items.filter(function (i) { return st.ids.indexOf(i.id) > -1; }).length;
      return '<div class="svc-cat' + (st.open[c.id] ? " open" : "") + '" data-cat="' + c.id + '"><button type="button" aria-expanded="' + !!st.open[c.id] + '">' + I(c.icon, 22) + esc(L(c.title)) +
        (n ? '<span class="cnt">' + n + "</span>" : "") + '<span class="chev">' + I("chevron", 18) + "</span></button><ul>" + items.map(function (i) {
          var price = i.p === 0 ? tr("Gratis", "Free") : SB.money(i.p);
          return '<li><label class="svc-opt"><input type="checkbox" value="' + i.id + '"' + (st.ids.indexOf(i.id) > -1 ? " checked" : "") + "><b>" + esc(L(i.n)) +
            (i.consulta ? '<span class="q">' + tr("presupuesto", "quote") + "</span>" : "") + "</b><small>" + esc(SB.dur(i.min)) + " · " + esc(L(i.d)) + "</small><em>" +
            (i.desde ? "<small>" + tr("desde", "from") + "</small>" : "") + price + "</em></label></li>";
        }).join("") + "</ul></div>";
    }).join("");
    renderTotal();
  }
  $("#svcPicker").addEventListener("click", function (e) {
    var b = e.target.closest(".svc-cat>button"); if (!b) return;
    var id = b.parentNode.dataset.cat; st.open[id] = !st.open[id]; b.parentNode.classList.toggle("open", st.open[id]); b.setAttribute("aria-expanded", st.open[id]);
  });
  $("#svcPicker").addEventListener("change", function (e) {
    var v = e.target.value; if (!v) return;
    if (e.target.checked) { if (st.ids.indexOf(v) < 0) st.ids.push(v); } else st.ids = st.ids.filter(function (x) { return x !== v; });
    st.fecha = st.hora = null;
    var cat = e.target.closest(".svc-cat"), n = $$("input:checked", cat).length, cnt = $(".cnt", cat);
    if (n && !cnt) $("button", cat).insertAdjacentHTML("beforeend", '<span class="cnt">' + n + "</span>"); else if (cnt) { if (n) cnt.textContent = n; else cnt.remove(); }
    var chev = $(".chev", cat); $("button", cat).appendChild(chev);
    renderTotal();
  });
  function renderTotal() {
    var sum = svcSum(st.ids);
    $("#svcTotal").innerHTML = st.ids.length ? "<b>" + money(sum) + "</b>" + st.ids.length + " " + (st.ids.length === 1 ? tr("servicio", "service") : tr("servicios", "services")) + " · " + SB.dur(sum.min) +
      (isConsulta() ? " · " + tr("con presupuesto previo", "quote first") : "") : tr("Marca al menos un servicio", "Pick at least one service");
    $("#toStep2").disabled = !st.ids.length;
  }
  $("#toStep2").onclick = function () { renderMechanics(); goStep(2); loadDays(); };

  /* ---------- Paso 2: día, hora y mecánico ---------- */
  function renderMechanics() {
    var cats = Object.keys(svcSum(st.ids).cats);
    var ok = TEAM.filter(function (m) { return m.cats.length && cats.every(function (c) { return m.cats.indexOf(c) > -1; }); });
    if (st.prefer !== "auto" && !ok.some(function (m) { return m.id === st.prefer; })) st.prefer = "auto";
    $("#mechPick").innerHTML = '<option value="auto">' + tr("Cualquier mecánico", "Any mechanic") + "</option>" + ok.map(function (m) { return '<option value="' + m.id + '"' + (st.prefer === m.id ? " selected" : "") + ">" + esc(m.name) + "</option>"; }).join("");
    $("#mechPick").hidden = isConsulta() || ok.length < 2;
  }
  $("#mechPick").onchange = function (e) { st.prefer = e.target.value; st.hora = null; loadDays(); };
  function api(url, opt) {
    return fetch(url, opt).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { j.status = r.status; throw j; } return j; }); });
  }
  function offline() {
    $("#days").innerHTML = "";
    $("#slots").innerHTML = '<div class="slots-empty">' + tr("La reserva online no está disponible ahora mismo. Pide tu cita por WhatsApp o llámanos al ", "Online booking isn't available right now. Book on WhatsApp or call us on ") +
      '<a href="tel:' + S.phone.replace(/\s/g, "") + '">' + S.phoneDisplay + "</a>.</div>";
    $("#slotsTitle").textContent = "";
  }
  function loadDays() {
    var q = "servicios=" + encodeURIComponent(st.ids.join(",")) + "&profesional=" + st.prefer;
    $("#dayTitle").textContent = isConsulta() ? tr("Elige el día que prefieres", "Choose your preferred day") : tr("Elige día", "Choose a day");
    $("#dayHint").textContent = isConsulta()
      ? tr("Este trabajo necesita presupuesto previo: elige el día y la hora que te vienen bien y te llamamos para confirmarlo.", "This job needs a quote first: choose a day and time that suit you and we'll call to confirm.")
      : tr("Los días en gris están completos o cerrados. Duración estimada: ", "Greyed-out days are full or closed. Estimated time: ") + SB.dur(svcSum(st.ids).min) + ".";
    $("#days").innerHTML = '<div class="slots-empty" style="width:100%">' + tr("Buscando huecos…", "Finding slots…") + "</div>"; $("#slots").innerHTML = ""; $("#slotsTitle").textContent = "";
    $("#toStep3").disabled = true;
    api("/api/dias?" + q).then(function (j) {
      st.info = j;
      $("#days").innerHTML = j.dias.map(function (d) {
        var dis = !d.abierto || !d.libres;
        return '<button type="button" class="day" data-f="' + d.fecha + '"' + (dis ? " disabled" : "") + ' aria-pressed="' + (d.fecha === st.fecha) + '"><small>' + esc(fmtDay(d.fecha, { weekday: "short" })) +
          "</small><b>" + +d.fecha.slice(8) + "</b><small>" + esc(fmtDay(d.fecha, { month: "short" })) + "</small><i>" + (!d.abierto ? tr("cerrado", "closed") : !d.libres ? tr("completo", "full") : j.consulta ? "✓" : d.libres + " " + tr("huecos", "slots")) + "</i></button>";
      }).join("");
      var first = j.dias.find(function (d) { return d.fecha === st.fecha && d.libres; }) || j.dias.find(function (d) { return d.abierto && d.libres; });
      if (first) pickDay(first.fecha); else $("#slots").innerHTML = '<div class="slots-empty">' + tr("No hay huecos en las próximas 3 semanas. Llámanos y te buscamos uno.", "No slots in the next 3 weeks. Call us and we'll find one.") + "</div>";
    }).catch(function (e) { if (e && e.status === 400) { $("#days").innerHTML = ""; $("#slots").innerHTML = '<div class="slots-empty">' + esc(e.error || "") + "</div>"; } else offline(); });
  }
  $("#days").addEventListener("click", function (e) { var b = e.target.closest(".day"); if (b && !b.disabled) pickDay(b.dataset.f); });
  function pickDay(f) {
    st.fecha = f; st.hora = null; $("#toStep3").disabled = true;
    $$("#days .day").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.f === f); if (b.dataset.f === f) b.scrollIntoView({ block: "nearest", inline: "nearest" }); });
    var title = fmtDay(f, { weekday: "long", day: "numeric", month: "long" });
    $("#slotsTitle").textContent = title.charAt(0).toUpperCase() + title.slice(1);
    $("#slots").innerHTML = '<div class="slots-empty">' + tr("Cargando horas…", "Loading times…") + "</div>";
    api("/api/disponibilidad?servicios=" + encodeURIComponent(st.ids.join(",")) + "&fecha=" + f + "&profesional=" + st.prefer).then(function (j) {
      if (st.fecha !== f) return;
      if (!j.horas.length) { $("#slots").innerHTML = '<div class="slots-empty">' + tr("Este día ya no quedan huecos. Prueba otro.", "No slots left on this day. Try another.") + "</div>"; return; }
      var am = j.horas.filter(function (h) { return h < "14:00"; }), pm = j.horas.filter(function (h) { return h >= "14:00"; });
      var grp = function (label, l) { return l.length ? '<div class="slot-group"><span>' + label + '</span><div class="slots">' + l.map(function (h) { return '<button type="button" class="slot" data-h="' + h + '" aria-pressed="false">' + h + "</button>"; }).join("") + "</div></div>" : ""; };
      $("#slots").innerHTML = grp(tr("Mañana", "Morning"), am) + grp(tr("Tarde", "Afternoon"), pm);
    }).catch(offline);
  }
  $("#slots").addEventListener("click", function (e) {
    var b = e.target.closest(".slot"); if (!b) return;
    st.hora = b.dataset.h; $$("#slots .slot").forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
    $("#toStep3").disabled = false;
  });
  $("#toStep3").onclick = function () { renderRecap(); goStep(3); setTimeout(function () { W.elements.nombre.focus({ preventScroll: true }); }, 300); };

  /* ---------- Paso 3: datos del cliente y del coche ---------- */
  function renderRecap() {
    var sum = svcSum(st.ids), mech = TEAM.find(function (m) { return m.id === st.prefer; });
    var rows = [[tr("Servicio", "Service"), st.ids.map(function (id) { return L(SB.svc(id).n); }).join(" + ")],
      [tr("Cuándo", "When"), fmtDay(st.fecha, { weekday: "long", day: "numeric", month: "long" }) + " · " + st.hora + (isConsulta() ? " (" + tr("a confirmar", "to be confirmed") + ")" : "")],
      [tr("Precio", "Price"), money(sum) + " · " + SB.dur(sum.min)]];
    if (mech) rows.push([tr("Mecánico", "Mechanic"), mech.name]);
    $("#recap").innerHTML = rows.map(function (r) { return "<dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd>"; }).join("");
    $$(".seg", W).forEach(function (s) { s.parentNode.hidden = isConsulta(); });
    if (sum.min > 60) { var r = W.querySelector("input[name=modalidad][value=deja]"); if (r && !W.dataset.modTouched) r.checked = true; }
    $("#submitBtn span").textContent = isConsulta() ? tr("Solicitar presupuesto", "Request quote") : tr("Confirmar cita", "Confirm appointment");
  }
  $$("input[name=modalidad]", W).forEach(function (r) { r.onchange = function () { W.dataset.modTouched = 1; }; });
  W.elements.matricula.addEventListener("input", function (e) { var p = e.target.selectionStart; e.target.value = e.target.value.toUpperCase(); e.target.setSelectionRange(p, p); });
  function markBad(name, msg) {
    var f = W.elements[name].closest(".field"); if (!f) return;
    f.setAttribute("data-bad", ""); var m = $(".err-msg", f); if (!m) { m = document.createElement("span"); m.className = "err-msg"; f.appendChild(m); } m.textContent = msg;
  }
  function clearBad() { $$("[data-bad]", W).forEach(function (f) { f.removeAttribute("data-bad"); var m = $(".err-msg", f); if (m) m.remove(); }); $("#formErr").hidden = true; }
  W.addEventListener("input", function (e) { var f = e.target.closest("[data-bad]"); if (f) { f.removeAttribute("data-bad"); var m = $(".err-msg", f); if (m) m.remove(); } });

  W.addEventListener("submit", function (e) {
    e.preventDefault(); if (st.step !== 3) return;
    clearBad();
    var el = W.elements, bad = false;
    var plate = el.matricula.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (el.nombre.value.trim().split(/\s+/).filter(function (w) { return w.length > 1; }).length < 2) { markBad("nombre", tr("Escribe nombre y al menos un apellido.", "Enter your name and at least one surname.")); bad = true; }
    if (el.telefono.value.replace(/\D/g, "").length < 9) { markBad("telefono", tr("Teléfono de 9 cifras.", "9-digit phone number.")); bad = true; }
    if (plate.length < 4 || !/\d/.test(plate) || !/[A-Z]/.test(plate)) { markBad("matricula", tr("Revisa la matrícula.", "Check the number plate.")); bad = true; }
    if (el.vehiculo.value.trim().length < 3) { markBad("vehiculo", tr("¿Qué coche es?", "Which car is it?")); bad = true; }
    if (el.email.value && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(el.email.value.trim())) { markBad("email", tr("Email no válido.", "Invalid email.")); bad = true; }
    if (!el.acepto.checked) { var x = $("#formErr"); x.textContent = tr("Para enviar la cita tienes que aceptar la política de privacidad.", "Please accept the privacy policy to book."); x.hidden = false; bad = true; }
    if (bad) { var first = $("[data-bad] input, [data-bad] textarea", W); if (first) first.focus(); return; }
    var btn = $("#submitBtn"), label = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    var body = { servicios: st.ids, fecha: st.fecha, hora: st.hora, profesional: st.prefer, nombre: el.nombre.value.trim(), telefono: el.telefono.value.trim(), matricula: el.matricula.value.trim(),
      vehiculo: el.vehiculo.value.trim(), km: el.km.value, email: el.email.value.trim(), modalidad: (W.querySelector("input[name=modalidad]:checked") || {}).value || "espera",
      observaciones: el.observaciones.value.trim(), acepto: true, web: el.web.value };
    api("/api/citas", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(function (j) {
      st.cita = j.cita; st.pendiente = j.pendiente; renderDone(); goStep(4);
    }).catch(function (x) {
      var m = $("#formErr");
      if (x && x.status === 409) { m.textContent = x.error; m.hidden = false; setTimeout(function () { goStep(2); loadDays(); }, 1800); }
      else { m.textContent = (x && x.error) || tr("No hemos podido enviar la cita. Inténtalo de nuevo o llámanos al ", "We couldn't send your booking. Try again or call us on ") + (x && x.error ? "" : S.phoneDisplay); m.hidden = false; }
    }).then(function () { btn.disabled = false; btn.innerHTML = label; });
  });

  /* ---------- Paso 4: confirmación ---------- */
  function renderDone() {
    var c = st.cita, p = st.pendiente;
    var rows = [[tr("Día", "Day"), fmtDay(c.fecha, { weekday: "long", day: "numeric", month: "long" })], [tr("Hora", "Time"), c.hora + (p ? " (" + tr("a confirmar", "to be confirmed") + ")" : " – " + c.hasta)],
      [tr("Servicio", "Service"), c.servicios.join(" + ")], [tr("Coche", "Car"), c.vehiculo + " · " + String(c.matricula).replace(/^(\d{4})([A-Z]{3})$/, "$1 $2")]];
    if (!p) rows.push([tr("Mecánico", "Mechanic"), c.profesional]);
    rows.push([tr("Precio", "Price"), c.precio === "gratis" ? tr("Gratis", "Free") : c.precio.replace("desde", tr("desde", "from"))]);
    $("#doneCard").innerHTML = '<div class="done-ico' + (p ? " pend" : "") + '">' + I(p ? "clock" : "check", 38, 2.6) + "</div>" +
      "<h3>" + (p ? tr("Solicitud recibida", "Request received") : tr("¡Cita confirmada!", "Appointment confirmed!")) + "</h3>" +
      '<p class="hint">' + (p ? tr("Te llamaremos en horario de taller con el presupuesto y para confirmar el día.", "We'll call you during opening hours with the quote and to confirm the day.")
        : tr("Te esperamos. Si necesitas cambiarla, escríbenos por WhatsApp o díselo al asistente.", "See you then. To change it, message us on WhatsApp or tell the assistant.")) + "</p>" +
      '<div class="ticket"><dl>' + rows.map(function (r) { return "<dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd>"; }).join("") + "</dl></div>" +
      '<div class="done-actions">' + (p ? "" : '<button type="button" class="btn btn-sm" id="icsBtn">' + I("calendar", 16) + tr("Añadir al calendario", "Add to calendar") + "</button>") +
      '<a class="btn btn-sm btn-ghost" target="_blank" rel="noopener" href="https://wa.me/' + S.whatsapp + "?text=" + encodeURIComponent(tr("Hola, tengo cita el ", "Hi, I have an appointment on ") + c.fecha + " " + c.hora + " (" + c.matricula + ").") + '">WhatsApp</a>' +
      '<button type="button" class="btn btn-sm btn-ghost" id="againBtn">' + tr("Pedir otra cita", "Book another") + "</button></div>";
    var ics = $("#icsBtn");
    if (ics) ics.onclick = function () {
      var d = c.fecha.replace(/-/g, ""), a = c.hora.replace(":", "") + "00", b = c.hasta.replace(":", "") + "00";
      var txt = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Talleres Vulcano//Cita//ES", "BEGIN:VEVENT", "UID:" + Date.now() + "@talleresvulcano", "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z",
        "DTSTART:" + d + "T" + a, "DTEND:" + d + "T" + b, "SUMMARY:" + S.fullName + ": " + c.servicios.join(" + "), "LOCATION:" + S.address.street + ", " + S.address.postalCode + " " + S.address.city,
        "DESCRIPTION:" + c.vehiculo + " (" + c.matricula + "). Tel. " + S.phoneDisplay, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
      var u = URL.createObjectURL(new Blob([txt], { type: "text/calendar" })), lnk = document.createElement("a");
      lnk.href = u; lnk.download = "cita-talleres-vulcano.ics"; document.body.appendChild(lnk); lnk.click(); lnk.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 1000);
    };
    $("#againBtn").onclick = function () { st.ids = []; st.fecha = st.hora = null; st.prefer = "auto"; W.reset(); delete W.dataset.modTouched; renderPicker(); goStep(1); };
  }

  /* ---------- Entrada desde otros botones ---------- */
  window.VForm = {
    preselect: function (ids, instant) {
      showTab("form");
      if (ids && ids.length) {
        st.ids = ids.filter(function (id) { var s = SB.svc(id); return s && s.reservable !== false; }); st.fecha = st.hora = null;
        st.ids.forEach(function (id) { st.open[SB.svc(id).cat] = true; });
        renderPicker(); renderMechanics(); goStep(st.ids.length ? 2 : 1, false); if (st.ids.length) loadDays();
      } else if (st.step === 4) { goStep(1, false); }
      $("#cita").scrollIntoView({ behavior: instant ? "instant" : "smooth" });
    },
    preferMechanic: function (id) { st.prefer = id; if (st.step === 2) { renderMechanics(); loadDays(); } }
  };

  SB.onLang(function () { renderPicker(); if (st.step === 2) { renderMechanics(); loadDays(); } if (st.step === 3) renderRecap(); if (st.step === 4) renderDone(); });
  st.open[CATS[0].id] = true;
  renderPicker(); goStep(1, false);
  try {
    var pf = JSON.parse(sessionStorage.getItem("formPrefill") || "null");
    if (pf) { sessionStorage.removeItem("formPrefill"); window.addEventListener("load", function () { setTimeout(function () { window.VForm.preselect(pf, true); }, 150); }); }
  } catch (e) {}
})();
