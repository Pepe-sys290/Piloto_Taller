/* Código común a todas las páginas: idioma (ES/EN), cabecera, menú móvil, pie y utilidades. Expone window.SB. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var lang = "es";
  try { lang = localStorage.getItem("lang") || ((navigator.language || "es").slice(0, 2) === "en" ? "en" : "es"); } catch (e) {}

  var SB = window.SB = {
    $: $, $$: $$,
    get lang() { return lang; },
    L: function (o) { return o && typeof o === "object" ? (o[lang] || o.es) : o; },
    tr: function (es, en) { return lang === "en" ? en : es; },
    esc: function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); },
    money: function (n) { return n.toLocaleString(lang === "en" ? "en-GB" : "es-ES", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + " €"; },
    // Precio de un servicio: "Gratis", "38 €" o "desde 120 €"
    price: function (s) { return s.p === 0 ? SB.tr("Gratis", "Free") : (s.desde ? SB.tr("desde ", "from ") : "") + SB.money(s.p); },
    // Duración legible: "45 min", "1 h 30"
    dur: function (m) { if (!m) return ""; var h = Math.floor(m / 60), r = m % 60; return h ? h + " h" + (r ? " " + String(r).padStart(2, "0") : "") : m + " min"; },
    setLang: function (l) { lang = l === "en" ? "en" : "es"; try { localStorage.setItem("lang", lang); } catch (e) {} apply(); },
    onLang: function (fn) { document.addEventListener("langchange", function () { fn(lang); }); },
    // Abre el asistente con un mensaje preparado (en la portada) o lleva a la portada con él
    ask: function (text, send) {
      if (window.VChat) { window.VChat.prefill(text, send); return; }
      try { sessionStorage.setItem("chatPrefill", JSON.stringify({ text: text, send: !!send })); } catch (e) {}
      location.href = "index.html#cita";
    },
    // Abre el formulario de cita con esos servicios ya marcados (en la portada) o lleva a la portada con ellos
    book: function (ids) {
      if (window.VForm) { window.VForm.preselect(ids); return; }
      try { sessionStorage.setItem("formPrefill", JSON.stringify(ids || [])); } catch (e) {}
      location.href = "index.html#cita";
    },
    // Busca un servicio por id
    svc: function (id) { var r = null; (window.SERVICES || []).forEach(function (c) { c.items.forEach(function (i) { if (i.id === id) r = Object.assign({ cat: c.id }, i); }); }); return r; }
  };
  // Días de la semana (0 = domingo)
  SB.DAYS = { es: ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"], en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] };

  // Traduce los textos fijos marcados con data-en (el español es el contenido original del HTML)
  function apply() {
    document.documentElement.lang = lang;
    $$("[data-en]").forEach(function (el) {
      if (el.dataset.es === undefined) el.dataset.es = el.innerHTML;
      el.innerHTML = lang === "en" ? el.dataset.en : el.dataset.es;
    });
    $$("[data-en-ph]").forEach(function (el) {
      if (el.dataset.esPh === undefined) el.dataset.esPh = el.placeholder;
      el.placeholder = lang === "en" ? el.dataset.enPh : el.dataset.esPh;
    });
    $$("[data-en-label]").forEach(function (el) {
      if (el.dataset.esLabel === undefined) el.dataset.esLabel = el.getAttribute("aria-label") || "";
      el.setAttribute("aria-label", lang === "en" ? el.dataset.enLabel : el.dataset.esLabel);
    });
    var t = document.querySelector("meta[name=title-en]");
    if (t) { if (!t.dataset.es) t.dataset.es = document.title; document.title = lang === "en" ? t.content : t.dataset.es; }
    $$(".lang-switch button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.lang === lang); });
    var bg = $("#burger"); if (bg) bg.setAttribute("aria-label", lang === "en" ? (bg.getAttribute("aria-expanded") === "true" ? "Close menu" : "Open menu") : (bg.getAttribute("aria-expanded") === "true" ? "Cerrar menú" : "Abrir menú"));
    document.dispatchEvent(new CustomEvent("langchange", { detail: lang }));
  }

  // Interruptor ES | EN
  $$(".lang-switch button").forEach(function (b) { b.addEventListener("click", function () { if (b.dataset.lang !== lang) SB.setLang(b.dataset.lang); }); });

  // Cabecera: sombra al bajar
  var hdr = $(".site-header");
  if (hdr) { var onScroll = function () { hdr.classList.toggle("solid", window.scrollY > 30); }; onScroll(); window.addEventListener("scroll", onScroll, { passive: true }); }

  // Menú móvil
  var nav = $("#menuNav"), burger = $("#burger");
  SB.closeNav = function () { if (nav) { nav.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); document.body.classList.remove("nav-open"); } };
  if (nav && burger) {
    burger.addEventListener("click", function () { var o = nav.classList.toggle("open"); burger.setAttribute("aria-expanded", o); document.body.classList.toggle("nav-open", o); });
    $$("a", nav).forEach(function (a) { a.addEventListener("click", SB.closeNav); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") SB.closeNav(); });
  }

  // Datos de contacto y pie
  var S = window.SITE;
  $$(".js-tel").forEach(function (a) { a.href = "tel:" + S.phone.replace(/\s/g, ""); });
  $$(".js-mail").forEach(function (a) { a.href = "mailto:" + S.email; a.textContent = S.email; });
  var soc = Object.keys(S.social).map(function (k) { return '<a target="_blank" rel="noopener" href="' + S.social[k] + '">' + k.charAt(0).toUpperCase() + k.slice(1) + "</a>"; }).join("");
  $$(".js-socials").forEach(function (el) { el.innerHTML = soc; });
  $$(".js-insta").forEach(function (a) { a.href = S.social.instagram; });
  $$(".js-year").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // Se aplica al final de la carga, cuando el resto de scripts ya han registrado sus onLang
  window.addEventListener("DOMContentLoaded", apply);
})();
