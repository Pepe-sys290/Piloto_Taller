/* Página de servicios y precios: categorías que se pasan, filtros, búsqueda, "Reservar" y lista imprimible. */
(function () {
  "use strict";
  var SB = window.SB, $ = SB.$, $$ = SB.$$, L = SB.L, esc = SB.esc, tr = SB.tr, CATS = window.SERVICES, TAGS = window.TAGS;
  // Filtros: etiquetas de los servicios + precio cerrado
  var FILTERS = { espera: TAGS.espera, cerrado: { es: "Precio cerrado", en: "Fixed price" }, garantia: TAGS.garantia, eco: TAGS.eco };
  var price = function (it) { return it.p === 0 ? tr("Gratis", "Free") : (it.desde ? "<small>" + tr("desde", "from") + "</small>" : "") + SB.money(it.p); };
  var st = { i: 0, q: "", f: [] };

  var fromHash = CATS.findIndex(function (c) { return "#" + c.id === location.hash; });
  if (fromHash > -1) st.i = fromHash;

  /* ---------- Filtros ---------- */
  function norm(s) { return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function passes(it) {
    for (var k = 0; k < st.f.length; k++) {
      var f = st.f[k];
      if (f === "cerrado" && (it.desde || it.consulta)) return false;
      if (f !== "cerrado" && it.tags.indexOf(f) < 0) return false;
    }
    if (st.q) { var hay = norm(it.n.es + " " + it.n.en + " " + it.d.es + " " + it.d.en); if (norm(st.q).split(/\s+/).some(function (w) { return hay.indexOf(w) < 0; })) return false; }
    return true;
  }
  var filtering = function () { return !!(st.q || st.f.length); };
  function toggle(arr, v) { var i = arr.indexOf(v); i > -1 ? arr.splice(i, 1) : arr.push(v); }
  function renderFilters() {
    $("#tagChips").innerHTML = Object.keys(FILTERS).map(function (k) {
      return '<button type="button" class="chip" data-f="' + k + '" aria-pressed="' + (st.f.indexOf(k) > -1) + '">' + esc(L(FILTERS[k])) + "</button>";
    }).join("");
    $("#clearFilters").hidden = !filtering();
  }
  $("#tagChips").addEventListener("click", function (e) { var b = e.target.closest("[data-f]"); if (b) { toggle(st.f, b.dataset.f); update(); } });
  $("#svcSearch").addEventListener("input", function (e) { st.q = e.target.value.trim(); update(); });
  $("#clearFilters").addEventListener("click", function () { st.q = ""; st.f = []; $("#svcSearch").value = ""; update(); });

  /* ---------- Pestañas ---------- */
  function renderTabs() {
    $("#secTabs").innerHTML = CATS.map(function (c, i) {
      var n = c.items.filter(passes).length;
      return '<button type="button" class="sec-tab" data-i="' + i + '" aria-current="' + (!st.q && i === st.i) + '"' + (filtering() && !n ? ' data-empty="1"' : "") + ">" +
        esc(L(c.title)) + (filtering() ? " <small>" + n + "</small>" : "") + "</button>";
    }).join("");
    var cur = $('#secTabs [aria-current="true"]');
    if (cur) { var bar = $("#secTabs"); bar.scrollTo({ left: cur.offsetLeft - bar.clientWidth / 2 + cur.clientWidth / 2, behavior: "smooth" }); }
  }
  $("#secTabs").addEventListener("click", function (e) {
    var b = e.target.closest(".sec-tab"); if (!b) return;
    if (st.q) { st.q = ""; $("#svcSearch").value = ""; }
    go(+b.dataset.i);
  });

  /* ---------- Servicios ---------- */
  function badges(it) {
    var h = it.tags.map(function (t) { return '<span class="badge ' + t + '">' + (TAGS[t].i ? TAGS[t].i + " " : "") + esc(L(TAGS[t])) + "</span>"; }).join("");
    return h ? '<div class="badges">' + h + "</div>" : "";
  }
  function foot(it) {
    var btn = it.reservable === false
      ? '<button type="button" class="book-btn alt" data-wa="' + it.id + '">' + tr("Pedir por WhatsApp", "Order on WhatsApp") + "</button>"
      : '<button type="button" class="book-btn' + (it.consulta ? " alt" : "") + '" data-book="' + it.id + '">' + (it.consulta ? tr("Pedir presupuesto", "Get a quote") : tr("Reservar", "Book")) + "</button>";
    return '<div class="svc-foot">' + (it.min ? '<span class="svc-dur">' + window.ICON("clock", 15, 2.2) + SB.dur(it.min) + "</span>" : "<span></span>") + btn + "</div>";
  }
  var star = function (it) { return it.star ? '<span class="star-tag">★ ' + tr("Muy pedido", "Popular") + "</span>" : ""; };
  function card(it) {
    return '<article class="svc-card"><div class="svc-img"><img loading="lazy" width="600" height="340" src="' + window.IMG(it.img, 700) + '" alt="' + esc(L(it.n)) + '">' + star(it) + "</div>" +
      '<div class="svc-body"><div class="svc-top"><h3>' + esc(L(it.n)) + '</h3><span class="price">' + price(it) + "</span></div><p>" + esc(L(it.d)) + "</p>" + badges(it) + foot(it) + "</div></article>";
  }
  function row(it, withThumb) {
    return '<article class="svc-row">' + (withThumb && it.img ? '<img class="thumb" loading="lazy" width="64" height="64" src="' + window.IMG(it.img, 160) + '" alt="">' : "") +
      '<div><div class="svc-top"><h3>' + esc(L(it.n)) + '</h3><span class="leader"></span><span class="price">' + price(it) + "</span></div><p>" + esc(L(it.d)) + "</p>" + badges(it) + foot(it) + "</div></article>";
  }
  var empty = function (msg) { return '<div class="sec-empty"><p>' + msg + '</p><button type="button" class="btn btn-ghost btn-sm" data-clear>' + tr("Quitar filtros", "Clear filters") + "</button></div>"; };

  function renderSection(dir) {
    var view = $("#secView"), html;
    if (st.q) {
      var total = 0;
      html = '<div class="search-head"><h2>' + tr("Resultados para", "Results for") + " «" + esc(st.q) + "»</h2></div>" + CATS.map(function (c) {
        var l = c.items.filter(passes); total += l.length;
        return l.length ? '<section><h3 class="res-title">' + esc(L(c.title)) + '</h3><div class="svc-list">' + l.map(function (it) { return row(it, true); }).join("") + "</div></section>" : "";
      }).join("");
      if (!total) html += empty(tr("No hay servicios que coincidan con tu búsqueda.", "No services match your search."));
    } else {
      var c = CATS[st.i], items = c.items.filter(passes), withImg = items.filter(function (it) { return it.img; }), rest = items.filter(function (it) { return !it.img; });
      html = '<header class="sec-banner"><img src="' + window.IMG(c.img, 1400) + '" alt=""><div class="sec-banner-in"><p class="eyebrow">' + (st.i + 1) + " / " + CATS.length + "</p><h2>" + esc(L(c.title)) + "</h2><p>" + esc(L(c.intro)) + "</p></div></header>";
      if (!items.length) html += empty(tr("Ningún servicio de esta categoría cumple los filtros.", "No services in this category match your filters."));
      if (withImg.length) html += '<div class="svc-cards">' + withImg.map(card).join("") + "</div>";
      if (rest.length) html += '<div class="svc-list cols">' + rest.map(function (it) { return row(it, false); }).join("") + "</div>";
    }
    view.classList.remove("anim-next", "anim-prev"); void view.offsetWidth;
    view.innerHTML = html;
    if (dir) view.classList.add(dir > 0 ? "anim-next" : "anim-prev");
    $$("[data-clear]", view).forEach(function (b) { b.onclick = function () { $("#clearFilters").click(); }; });
    renderPager();
  }
  // "Reservar" / "Pedir presupuesto": lleva al formulario de la portada con el servicio ya marcado
  function findItem(id) { var r; CATS.forEach(function (c) { c.items.forEach(function (i) { if (i.id === id) r = i; }); }); return r; }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-book],[data-wa],[data-book-pre]"); if (!b) return;
    if (b.dataset.bookPre) { SB.book([b.dataset.bookPre]); return; }
    var it = findItem(b.dataset.book || b.dataset.wa);
    if (b.dataset.wa) { window.open("https://wa.me/" + window.SITE.whatsapp + "?text=" + encodeURIComponent(tr("Hola, quiero: ", "Hi, I'd like: ") + L(it.n)), "_blank", "noopener"); return; }
    SB.book([it.id]);
  });

  function renderPager() {
    var p = $("#secPager");
    if (st.q) { p.innerHTML = ""; return; }
    var prev = CATS[st.i - 1], next = CATS[st.i + 1];
    p.innerHTML =
      (prev ? '<button type="button" class="pg prev" data-go="-1"><span>← ' + tr("Anterior", "Previous") + "</span><b>" + esc(L(prev.title)) + "</b></button>" : "<span></span>") +
      '<div class="dots">' + CATS.map(function (c, i) { return '<button type="button" data-i="' + i + '" aria-label="' + esc(L(c.title)) + '"' + (i === st.i ? ' aria-current="true"' : "") + "></button>"; }).join("") + "</div>" +
      (next ? '<button type="button" class="pg next" data-go="1"><span>' + tr("Siguiente", "Next") + " →</span><b>" + esc(L(next.title)) + "</b></button>" : "<span></span>");
  }
  $("#secPager").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.go) go(st.i + +b.dataset.go, true); else go(+b.dataset.i, true);
  });

  function go(i, scroll) {
    if (i < 0 || i >= CATS.length) return;
    var dir = i === st.i ? 0 : i > st.i ? 1 : -1; st.i = i;
    history.replaceState(null, "", "#" + CATS[i].id);
    renderTabs(); renderSection(dir);
    if (scroll) { var top = $("#svcBar").getBoundingClientRect().top + window.scrollY - 64; if (window.scrollY > top) window.scrollTo({ top: top, behavior: "smooth" }); }
  }
  function update() { renderFilters(); renderTabs(); renderSection(0); }

  // Pasar con el teclado y deslizando en el móvil
  document.addEventListener("keydown", function (e) {
    if (st.q || /input|textarea|select/i.test(e.target.tagName)) return;
    if (e.key === "ArrowRight") go(st.i + 1, true); else if (e.key === "ArrowLeft") go(st.i - 1, true);
  });
  var tx = null, ty = null, view = $("#secView");
  view.addEventListener("touchstart", function (e) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  view.addEventListener("touchend", function (e) {
    if (tx == null || st.q) return;
    var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; tx = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) go(st.i + (dx < 0 ? 1 : -1), true);
  }, { passive: true });

  /* ---------- Lista de precios imprimible (todos los servicios, sin filtros ni fotos) ---------- */
  function renderPrint() {
    var S = window.SITE;
    $("#printList").innerHTML = '<header class="pl-head"><div class="pl-brand">' + esc(S.fullName) + "</div><div>" + esc(L(S.tagline)) + '</div><div class="pl-contact">' +
      esc(S.address.street + " · " + S.address.postalCode + " " + S.address.city + " · " + S.phoneDisplay + " · " + S.url.replace(/^https?:\/\/(www\.)?/, "")) + "</div></header>" +
      '<div class="pl-body">' + CATS.map(function (c) {
        return '<section class="pl-sec"><h2>' + esc(L(c.title)) + "</h2>" + c.items.map(function (it) {
          var meta = [it.min ? SB.dur(it.min) : ""].concat(it.tags.map(function (t) { return L(TAGS[t]); })).filter(Boolean).join(" · ");
          return '<div class="pl-item"><div class="pl-line"><b>' + esc(L(it.n)) + '</b><span class="pl-dots"></span><span>' + SB.price(it) + "</span></div>" +
            "<p>" + esc(L(it.d)) + "</p>" + (meta ? '<p class="pl-meta">' + esc(meta) + "</p>" : "") + "</div>";
        }).join("") + "</section>";
      }).join("") + "</div>" +
      '<footer class="pl-foot">' + tr("Precios con IVA incluido. Pide cita en ", "Prices include VAT. Book at ") + esc(S.url.replace(/^https?:\/\//, "")) + tr(", por WhatsApp (", ", on WhatsApp (") + esc(S.whatsappDisplay) + tr(") o en el ", ") or call ") + esc(S.phoneDisplay) + ".</footer>";
  }
  $("#printBtn").addEventListener("click", function () { renderPrint(); window.print(); });
  window.addEventListener("beforeprint", renderPrint);

  $("#pageHeroImg").src = window.IMG(window.STUDIO_IMG, 1800);
  SB.onLang(function () { update(); renderPrint(); });
  if (/[?&]imprimir=1/.test(location.search)) window.addEventListener("load", function () { setTimeout(function () { renderPrint(); window.print(); }, 300); });
})();
