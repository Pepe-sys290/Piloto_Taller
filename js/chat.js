/* Asistente de citas (pestaña "Asistente" de #cita). Habla con /api/chat. Expone window.VChat.prefill(). */
(function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); };
  var log = $("#chatLog"), form = $("#chatForm"), input = $("#chatInput"), quick = $("#chatQuick");
  if (!log) return;
  var KEY = "chatVulcano";
  var lang = function () { return document.documentElement.lang === "en" ? "en" : "es"; };
  var T = {
    es: { hi: "¡Hola! 👋 Soy el asistente de Talleres Vulcano. Cuéntame qué le pasa a tu coche o qué necesitas (revisión, ITV, frenos, neumáticos…) y te busco hueco. También puedo cambiar o cancelar tu cita.",
      q: ["Quiero hacer la revisión", "Me chirrían los frenos", "Se me ha encendido un testigo", "Cambiar o cancelar mi cita"],
      ph: "Escribe un mensaje…", err: "No he podido conectar. Inténtalo de nuevo, usa el formulario o llámanos.", ok: "Cita confirmada", mod: "Cita modificada", can: "Cita cancelada", sol: "Solicitud de presupuesto enviada",
      with: "con", typing: "escribiendo…", espera: "Espera en el taller", deja: "Deja el coche" },
    en: { hi: "Hi! 👋 I'm the Talleres Vulcano assistant. Tell me what's wrong with your car or what you need (service, MOT, brakes, tyres…) and I'll find you a slot. I can also change or cancel your booking.",
      q: ["I need a service", "My brakes are squeaking", "A warning light came on", "Change or cancel my booking"],
      ph: "Type a message…", err: "I couldn't connect. Please try again, use the form or give us a call.", ok: "Appointment confirmed", mod: "Appointment updated", can: "Appointment cancelled", sol: "Quote request sent",
      with: "with", typing: "typing…", espera: "Waiting at the workshop", deja: "Dropping the car off" }
  };
  var t = function (k) { return T[lang()][k]; };

  var state;
  try { state = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { state = null; }
  if (!state || !state.sid) state = { sid: newSid(), items: [] };
  function newSid() { return (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()).replace(/-/g, ""); }
  function persist() { try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  function fmt(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\n/g, "<br>"); }
  var hhmm = function () { return new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }); };

  // Tarjeta de cita creada / cambiada / cancelada / solicitud (eventos que devuelve el servidor)
  function card(ev) {
    var r = ev.cita || {}, title = { creada: t("ok"), modificada: t("mod"), cancelada: t("can"), solicitud: t("sol") }[ev.tipo];
    var d = new Date(r.fecha + "T12:00:00").toLocaleDateString(lang() === "en" ? "en-GB" : "es-ES", { weekday: "long", day: "numeric", month: "long" });
    var icon = ev.tipo === "cancelada" ? "✕" : ev.tipo === "solicitud" ? "⏳" : "✓";
    return '<div class="chat-card ' + ev.tipo + '"><b><i aria-hidden="true">' + icon + "</i> " + esc(title) + "</b>" +
      '<span class="cc-when">' + esc(d) + " · " + esc(r.hora) + (r.hasta && ev.tipo !== "solicitud" ? "–" + esc(r.hasta) : "") + "</span>" +
      "<span>" + esc((r.servicios || []).join(" + ")) + "</span>" +
      (r.vehiculo ? '<span class="cc-car">🚗 ' + esc(r.vehiculo) + (r.matricula ? " · " + esc(String(r.matricula).replace(/^(\d{4})([A-Z]{3})$/, "$1 $2")) : "") + "</span>" : "") +
      '<span class="cc-meta">' + (r.profesional && r.profesional !== "por asignar" ? t("with") + " " + esc(r.profesional) + " · " : "") + esc(r.precio || "") +
      (r.modalidad && ev.tipo !== "solicitud" ? " · " + t(r.modalidad) : "") + "</span>" +
      '<span class="cc-name">' + esc(r.nombre || "") + "</span>" +
      (r.observaciones ? "<span>💬 " + esc(r.observaciones) + "</span>" : "") + "</div>";
  }
  function draw(it) {
    var el = document.createElement("div");
    if (it.card) { el.className = "msg bot has-card"; el.innerHTML = card(it.card); }
    else { el.className = "msg " + it.who + (it.error ? " error" : ""); el.innerHTML = fmt(it.text) + "<time>" + it.time + "</time>"; }
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
  }
  function add(it) { state.items.push(it); persist(); draw(it); }
  function renderAll() {
    log.innerHTML = "";
    draw({ who: "bot", text: t("hi"), time: "" });
    state.items.forEach(draw);
    renderQuick();
    input.placeholder = t("ph");
  }
  function renderQuick() {
    quick.innerHTML = "";
    if (state.items.length) return;
    t("q").forEach(function (q) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = q;
      b.onclick = function () { send(q); }; quick.appendChild(b);
    });
  }

  var busy = false;
  function send(text) {
    text = text.trim(); if (!text || busy) return;
    busy = true; form.classList.add("busy");
    add({ who: "me", text: text, time: hhmm() }); quick.innerHTML = "";
    var typing = document.createElement("div"); typing.className = "msg bot typing"; typing.innerHTML = "<i></i><i></i><i></i><span class='sr'>" + t("typing") + "</span>";
    log.appendChild(typing); log.scrollTop = log.scrollHeight;
    fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId: state.sid, mensaje: text }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw j; return j; }); })
      .then(function (j) {
        typing.remove();
        (j.eventos || []).forEach(function (ev) { add({ card: ev }); });
        add({ who: "bot", text: j.texto, time: hhmm() });
      })
      .catch(function (e) { typing.remove(); add({ who: "bot", text: (e && e.error) || t("err"), time: hhmm(), error: true }); })
      .then(function () { busy = false; form.classList.remove("busy"); input.focus({ preventScroll: true }); });
  }

  form.addEventListener("submit", function (e) { e.preventDefault(); var v = input.value; input.value = ""; autosize(); send(v); });
  input.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
  function autosize() { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 120) + "px"; }
  input.addEventListener("input", autosize);
  $("#chatReset").onclick = function () { state = { sid: newSid(), items: [] }; persist(); renderAll(); input.focus(); };
  document.addEventListener("langchange", renderAll);

  // Mensaje preparado desde otro botón: abre la pestaña del asistente y lo deja escrito
  window.VChat = {
    prefill: function (text, autoSend, instant) {
      if (window.VTabs) window.VTabs.show("chat");
      $("#cita").scrollIntoView({ behavior: instant ? "instant" : "smooth" });
      if (autoSend) { send(text); return; }
      input.value = text; autosize();
      setTimeout(function () { input.focus({ preventScroll: true }); input.setSelectionRange(input.value.length, input.value.length); }, 500);
    }
  };
  renderAll();
  try {
    var pf = JSON.parse(sessionStorage.getItem("chatPrefill") || "null");
    if (pf) { sessionStorage.removeItem("chatPrefill"); window.addEventListener("load", function () { setTimeout(function () { window.VChat.prefill(pf.text, pf.send, true); }, 150); }); }
  } catch (e) {}
})();
