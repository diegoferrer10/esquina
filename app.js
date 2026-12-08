/* La EsQuina · lógica del sitio público. Datos: data.js + panel (core.js → Store). */
(() => {
"use strict";
const { Store, I18N, Local, track, toast, $, $$, esc, money, fmt12, toMin, nowDR, openState, statusText, TERM_ES } = window.ESQ;
const t = (k, v) => I18N.t(k, v);
const on = (sel, ev, fn) => { const el = $(sel); if (el) el.addEventListener(ev, fn); };
// En el local (escanearon el QR de la mesa) no se ofrece el carrito: se pide al mesero.
const EN_LOCAL = Local.active();
const HAS_CART = !!document.getElementById("cart") && !EN_LOCAL;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

let DATA = Store.load();
let ITEMS = {};
function indexItems() {
  ITEMS = {};
  DATA.menu.forEach((c) => c.items.forEach((it) => (ITEMS[it.id] = { ...it, catId: c.id, cat: c.cat })));
}
indexItems();

const priceTxt = (p) => (p == null || p === "" ? t("item.ask") : money(p));
function openWhatsApp(text) {
  window.open(`https://wa.me/${DATA.negocio.whatsapp}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
}

/* ============ Contacto, horario, aviso ============ */
function renderContact() {
  const n = DATA.negocio;
  const tel = "+1" + n.telefono.replace(/\D/g, "").slice(-10);
  $$("[data-tel]").forEach((a) => { a.href = "tel:" + tel; if (!a.querySelector("svg")) a.textContent = n.telefono; });
  $$("[data-wa]").forEach((a) => (a.href = "https://wa.me/" + n.whatsapp));
  $$("[data-map]").forEach((a) => (a.href = n.mapa));
  $$("[data-ig]").forEach((a) => { a.href = "https://www.instagram.com/" + n.instagram; if (a.textContent.startsWith("@")) a.textContent = "@" + n.instagram; });
  $$("[data-addr]").forEach((s) => (s.textContent = n.direccion));
  $$("[data-city]").forEach((s) => (s.textContent = n.ciudad));
  if ($("#gal-more")) $("#gal-more").textContent = t("gal.more", { ig: n.instagram });

  // Horario agrupado: "Lunes a domingo · 12:00 pm – 12:00 am" o por día.
  const H = DATA.horario, days = t("days");
  const fmtH = (h) => (h ? `${fmt12(toMin(h[0]))} – ${fmt12(toMin(h[1]))}` : t("hours.closed"));
  const order = [1, 2, 3, 4, 5, 6, 0];
  const same = order.every((d) => JSON.stringify(H[d]) === JSON.stringify(H[1]));
  const html = same && H[1]
    ? `${t("hours.all")} · ${fmtH(H[1])}`
    : order.map((d) => `${days[d]}: ${fmtH(H[d])}`).join("<br>");
  if ($("#hours-text")) $("#hours-text").innerHTML = html;
  if ($("#hours-ftr")) $("#hours-ftr").innerHTML = same && H[1] ? `${t("hours.all")}<br>${fmtH(H[1])}` : html;
}
function renderStatus() {
  const s = statusText(DATA);
  $$("[data-status]").forEach((el) => {
    el.classList.toggle("is-open", s.open);
    el.querySelector("span").textContent = el.hasAttribute("data-long") ? s.long : s.short;
  });
  $$("[data-status-long]").forEach((el) => (el.textContent = s.long));
  renderCart();
}
function renderNotice() {
  const a = DATA.aviso, box = $("#notice");
  const txt = I18N.f(a, "texto");
  let dismissed = null; try { dismissed = sessionStorage.getItem("esquina-aviso"); } catch {}
  box.hidden = !(a.activo && txt) || dismissed === txt;
  $("#notice-text").textContent = txt;
  document.documentElement.classList.toggle("has-notice", !box.hidden);
}
on(".notice-x", "click", () => {
  try { sessionStorage.setItem("esquina-aviso", $("#notice-text").textContent); } catch {}
  renderNotice();
});

/* ============ Disponibilidad de pedidos ============ */
function orderAvailability() {
  const p = DATA.pedidos;
  if (!p.activos) return { ok: false, msg: t("cart.off", { tel: DATA.negocio.telefono }) };
  const s = openState(DATA);
  const when = (st) => {
    if (st.opensAt == null) return "";
    const d = st.dayOffset <= 1 ? t("day." + st.dayOffset) : t("dow")[st.dow];
    return `${d} ${I18N.lang === "en" ? "from" : "desde las"} ${fmt12(st.opensAt)}`;
  };
  if (!s.open) return { ok: false, msg: t("cart.closed", { when: when(s) }) };
  if (s.minsLeft <= (p.ultimoPedidoMin || 0)) {
    // buscar próxima apertura
    const n = nowDR(DATA.negocio.zonaHoraria);
    for (let i = 1; i <= 7; i++) {
      const h = DATA.horario[(n.dow + i) % 7];
      if (h) return { ok: false, msg: t("cart.last", { when: when({ opensAt: toMin(h[0]), dayOffset: i, dow: (n.dow + i) % 7 }) }) };
    }
    return { ok: false, msg: t("cart.last", { when: "" }) };
  }
  return { ok: true };
}

/* ============ Carrito ============ */
const CART_KEY = "esquina-pedido-v2";
let lines = [];
try { lines = JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch { lines = []; }
const cleanLines = () => { lines = lines.filter((l) => ITEMS[l.id] && l.qty > 0 && !ITEMS[l.id].agotado && !ITEMS[l.id].oculto); };
cleanLines();
const saveCart = () => { try { localStorage.setItem(CART_KEY, JSON.stringify(lines)); } catch {} };
const qtyOf = (id) => lines.filter((l) => l.id === id).reduce((a, l) => a + l.qty, 0);
const count = () => lines.reduce((a, l) => a + l.qty, 0);
const subtotal = () => lines.reduce((a, l) => a + (ITEMS[l.id].precio || 0) * l.qty, 0);
const unpriced = () => lines.some((l) => ITEMS[l.id].precio == null || ITEMS[l.id].precio === "");
let orderType = null, zoneId = "";

function addLine(id, term, nota) {
  const same = lines.find((l) => l.id === id && (l.term || "") === (term || "") && (l.nota || "") === (nota || ""));
  if (same) same.qty++; else lines.push({ lid: Math.random().toString(36).slice(2, 8), id, qty: 1, term: term || "", nota: nota || "" });
  afterCartChange(id, true);
}
function decItem(id) {
  for (let i = lines.length - 1; i >= 0; i--) if (lines[i].id === id) { lines[i].qty--; break; }
  lines = lines.filter((l) => l.qty > 0);
  afterCartChange(id);
}
function afterCartChange(id, added) {
  saveCart();
  $$(`[data-add="${CSS.escape(id)}"]`).forEach((el) => (el.outerHTML = addControl(id)));
  renderCart();
  if (added) {
    toast(t("toast.added", { n: ITEMS[id].nombre }));
    track("plato_agregado", ITEMS[id].nombre);
    const c = $("#cart-count"); if (c) c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump");
  }
}
function addControl(id) {
  const it = ITEMS[id], q = qtyOf(id);
  if (!HAS_CART) return it.agotado ? `<span class="soldout" data-add="${id}">${t("item.soldout")}</span>` : "";
  if (it.agotado) return `<span class="soldout" data-add="${id}">${t("item.soldout")}</span>`;
  if (!q) return `<span class="add" data-add="${id}"><button type="button" class="add-btn" data-act="inc" aria-label="${esc(t("item.add", { n: it.nombre }))}">+</button></span>`;
  return `<span class="add has" data-add="${id}">
    <button type="button" class="add-btn" data-act="dec" aria-label="${esc(t("item.dec", { n: it.nombre }))}">−</button>
    <span class="add-qty">${q}</span>
    <button type="button" class="add-btn" data-act="inc" aria-label="${esc(t("item.inc", { n: it.nombre }))}">+</button></span>`;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest(".add-btn");
  if (!b) return;
  const lineEl = b.closest("[data-line]");
  if (lineEl) { // controles dentro del carrito: por línea
    const l = lines.find((x) => x.lid === lineEl.dataset.line);
    if (!l) return;
    l.qty += b.dataset.act === "inc" ? 1 : -1;
    lines = lines.filter((x) => x.qty > 0);
    afterCartChange(l.id, b.dataset.act === "inc");
    return;
  }
  const id = b.closest("[data-add]").dataset.add;
  if (b.dataset.act === "dec") return decItem(id);
  if (ITEMS[id].opciones === "termino") return openTerm(id, b);
  addLine(id);
  requestAnimationFrame(() => $(`[data-add="${CSS.escape(id)}"] [data-act="inc"]`)?.focus({ preventScroll: true }));
});

function lineLabel(l) {
  const extra = [l.term && (I18N.lang === "en" ? t("term.opts")[TERM_ES.indexOf(l.term)] || l.term : l.term), l.nota].filter(Boolean).join(" · ");
  return extra;
}
function renderCart() {
  if (!HAS_CART) return;
  cleanLines();
  const n = count();
  $("#cart-pill").hidden = n === 0;
  $("#cart-count").textContent = n;
  const zones = DATA.pedidos.zonas || [];
  const zone = zones.find((z) => z.id === zoneId);
  const fee = orderType === "delivery" && zone && zone.costo != null ? Number(zone.costo) : 0;
  const sub = subtotal();
  $("#cart-total").textContent = money(sub);
  $("#cart-subtotal").textContent = money(sub);
  $("#fee-row").hidden = orderType !== "delivery";
  $("#cart-fee").textContent = orderType === "delivery" ? (zone && zone.costo != null ? money(zone.costo) : t("cart.feeTbd")) : "";
  $("#cart-grand").textContent = money(sub + fee) + (unpriced() || (orderType === "delivery" && (!zone || zone.costo == null)) ? " +" : "");

  $("#cart-list").innerHTML = lines.map((l) => {
    const it = ITEMS[l.id], extra = lineLabel(l);
    return `<li data-line="${l.lid}"><span class="c-name">${esc(it.nombre)}</span>
      <span class="c-price">${extra ? `<em>${esc(extra)}</em> · ` : ""}${it.precio == null ? t("cart.feeTbd") : `${money(it.precio)} ${t("cart.each")}`}</span>
      <span class="add has"><button type="button" class="add-btn" data-act="dec" aria-label="−">−</button><span class="add-qty">${l.qty}</span><button type="button" class="add-btn" data-act="inc" aria-label="+">+</button></span></li>`;
  }).join("");
  $("#cart-empty").hidden = n > 0;
  $("#order-form").hidden = n === 0;
  $("#cart-clear").hidden = n === 0;

  const av = orderAvailability();
  const alert = $("#cart-alert");
  alert.hidden = av.ok; alert.textContent = av.msg || "";
  const min = Number(DATA.pedidos.minimoDelivery) || 0;
  const minEl = $("#cart-min");
  const short = orderType === "delivery" && min > 0 && sub < min;
  minEl.hidden = !short;
  if (short) minEl.textContent = t("cart.min", { m: money(min), f: money(min - sub) });
  $("#order-send").disabled = n === 0 || !av.ok || short;
  $("#cart-eta").textContent = orderType ? t("cart.eta", { t: orderType === "delivery" ? DATA.pedidos.tiempoDelivery : DATA.pedidos.tiempoRecoger }) : "";
}

function initOrderForm() {
  if (!HAS_CART) return;
  const seg = $("#order-type"), p = DATA.pedidos;
  const opts = [];
  if (p.recoger) opts.push(["recoger", "cart.pickup"]);
  if (p.delivery) opts.push(["delivery", "cart.delivery"]);
  if (!opts.find((o) => o[0] === orderType)) orderType = opts[0] ? opts[0][0] : null;
  seg.innerHTML = opts.map(([v, k]) => `<button type="button" class="chip" role="radio" data-v="${v}">${t(k)}</button>`).join("");
  seg.hidden = opts.length < 2;
  const zs = $("#zona");
  zs.innerHTML = `<option value="">—</option>` + (p.zonas || []).map((z) => `<option value="${esc(z.id)}">${esc(z.nombre)}${z.costo != null && z.costo !== "" ? ` · ${money(z.costo)}` : ""}</option>`).join("");
  zs.value = zoneId;
  const sync = () => {
    $$(".chip", seg).forEach((c) => c.setAttribute("aria-checked", String(c.dataset.v === orderType)));
    $("#deliv").hidden = orderType !== "delivery";
    renderCart();
  };
  seg.onclick = (e) => { const c = e.target.closest(".chip"); if (c) { orderType = c.dataset.v; sync(); } };
  zs.onchange = () => { zoneId = zs.value; renderCart(); };
  sync();
}
on("#order-form", "submit", (e) => {
  e.preventDefault();
  const f = e.target, err = $("#o-error");
  const nombre = f.nombre.value.trim(), dir = f.direccion.value.trim(), nota = f.nota.value.trim();
  ["nombre", "direccion", "zona"].forEach((k) => f[k].removeAttribute("aria-invalid"));
  let msg = "", bad = null;
  if (!nombre) { msg = t("err.name"); bad = f.nombre; }
  else if (orderType === "delivery" && !zoneId) { msg = t("err.zone"); bad = f.zona; }
  else if (orderType === "delivery" && !dir) { msg = t("err.addr"); bad = f.direccion; }
  err.hidden = !msg; err.textContent = msg;
  if (bad) { bad.setAttribute("aria-invalid", "true"); bad.focus(); return; }
  if (!orderAvailability().ok) return;

  const n = nowDR(DATA.negocio.zonaHoraria);
  const num = `EQ-${String(n.d).padStart(2, "0")}${String(n.mo).padStart(2, "0")}-${Math.floor(Math.random() * 9000 + 1000)}`;
  const zone = (DATA.pedidos.zonas || []).find((z) => z.id === zoneId);
  const fee = orderType === "delivery" && zone && zone.costo != null ? Number(zone.costo) : 0;
  const sub = subtotal();
  // El mensaje siempre va en español: lo lee el personal del restaurante.
  const rows = lines.map((l) => {
    const it = ITEMS[l.id];
    const extra = [l.term, l.nota].filter(Boolean).join(", ");
    return `• ${l.qty} × ${it.nombre}${extra ? ` (${extra})` : ""} — ${it.precio == null ? "por confirmar" : money(it.precio * l.qty)}`;
  });
  const text = [
    `🧾 *Pedido ${num}*`, "",
    ...rows, "",
    `Subtotal: ${money(sub)}${unpriced() ? " + artículos por confirmar" : ""}`,
    orderType === "delivery" ? `Envío (${zone ? zone.nombre : "—"}): ${zone && zone.costo != null ? money(zone.costo) : "por confirmar"}` : null,
    `*Total: ${money(sub + fee)}*${unpriced() || (orderType === "delivery" && (!zone || zone.costo == null)) ? " + por confirmar" : ""}`, "",
    `Tipo: ${orderType === "delivery" ? "Delivery" : "Para recoger"}`,
    `Nombre: ${nombre}`,
    orderType === "delivery" ? `Dirección: ${dir}` : null,
    nota ? `Nota: ${nota}` : null,
    I18N.lang === "en" ? "(Cliente escribió desde la versión en inglés)" : null,
  ].filter((x) => x !== null).join("\n");
  track("pedido_enviado", { num, total: sub + fee, tipo: orderType, platos: count() });
  openWhatsApp(text);
  toast(t("toast.wa"));
});
on("#cart-clear", "click", () => {
  const ids = [...new Set(lines.map((l) => l.id))];
  lines = []; saveCart();
  ids.forEach((id) => $$(`[data-add="${CSS.escape(id)}"]`).forEach((el) => (el.outerHTML = addControl(id))));
  renderCart(); toast(t("toast.cleared"));
});

/* ============ Diálogos (carrito y término) ============ */
let lastFocus = null;
function openDialog(el, focusSel) {
  lastFocus = document.activeElement;
  el.hidden = false; document.body.style.overflow = "hidden";
  (el.querySelector(focusSel) || el.querySelector("button")).focus();
}
function closeDialog(el) {
  el.hidden = true;
  if ($$(".sheet").every((s) => s.hidden)) document.body.style.overflow = "";
  lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
}
function trapFocus(container, e) {
  const f = $$('button:not([disabled]), [href], input, select, textarea', container).filter((x) => x.offsetParent !== null);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
$$(".sheet [data-close]").forEach((b) => b.addEventListener("click", () => closeDialog(b.closest(".sheet"))));
document.addEventListener("keydown", (e) => {
  const open = $$(".sheet").reverse().find((s) => !s.hidden);
  if (!open) return;
  if (e.key === "Escape") closeDialog(open);
  if (e.key === "Tab") trapFocus(open, e);
});
on("#cart-pill", "click", () => { track("carrito_abierto"); openDialog($("#cart"), ".sheet-head .icon-btn"); });

let termId = null;
function openTerm(id) {
  termId = id;
  const it = ITEMS[id];
  $("#term-title").textContent = t("term.title", { n: it.nombre });
  $("#term-opts").innerHTML = TERM_ES.map((v, i) => `<button type="button" class="chip" role="radio" aria-checked="${i === 2}" data-v="${esc(v)}">${esc(t("term.opts")[i])}</button>`).join("");
  $("#term-form").nota.value = "";
  openDialog($("#term"), '#term-opts [aria-checked="true"]');
}
on("#term-opts", "click", (e) => {
  const c = e.target.closest(".chip"); if (!c) return;
  $$("#term-opts .chip").forEach((x) => x.setAttribute("aria-checked", String(x === c)));
});
on("#term-form", "submit", (e) => {
  e.preventDefault();
  const sel = $('#term-opts [aria-checked="true"]');
  const nota = e.target.nota.value.trim();
  closeDialog($("#term"));
  addLine(termId, sel ? sel.dataset.v : "", nota);
});

/* ============ Especialidades ============ */
function renderSignature() {
  if (!$("#signature")) return;
  const ids = (DATA.destacados || []).filter((id) => ITEMS[id] && !ITEMS[id].oculto).slice(0, 4);
  $("#signature").innerHTML = ids.map((id, i) => {
    const it = ITEMS[id];
    return `<article class="sig${it.agotado ? " is-out" : ""}">
      <span class="sig-num">0${i + 1}</span>
      ${it.tag === "Más popular" ? `<span class="sig-tag">${t("tag.Más popular")}</span>` : ""}
      <h3>${esc(it.nombre)}</h3>
      <p>${esc(I18N.f(it, "desc"))}</p>
      <div class="sig-foot"><span class="sig-price">${priceTxt(it.precio)}</span>${HAS_CART ? addControl(id) : it.agotado ? `<span class="soldout">${t("item.soldout")}</span>` : `<a class="sig-order" href="menu.html#cat-${it.catId}">${t("sig.order")}</a>`}</div>
    </article>`;
  }).join("");
}

/* ============ Menú ============ */
const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
function hl(text, q) {
  if (!q) return esc(text);
  const i = norm(text).indexOf(q);
  if (i < 0) return esc(text);
  return esc(text.slice(0, i)) + "<mark>" + esc(text.slice(i, i + q.length)) + "</mark>" + esc(text.slice(i + q.length));
}
function renderMenu() {
  if (!$("#menu-body")) return;
  const q = norm($("#menu-search").value.trim());
  let html = "";
  DATA.menu.forEach((c) => {
    const rows = c.items.filter((it) => !it.oculto)
      .filter((it) => !q || norm(it.nombre).includes(q) || norm(it.desc).includes(q) || norm(it.desc_en).includes(q) || norm(c.cat).includes(q) || norm(c.cat_en).includes(q));
    if (!rows.length) return;
    html += `<section class="menu-cat" id="cat-${c.id}" aria-labelledby="h-${c.id}">
      <div class="menu-cat-head"><h3 id="h-${c.id}">${esc(I18N.f(c, "cat"))}</h3>${c.nota ? `<span>${esc(I18N.f(c, "nota"))}</span>` : ""}</div>
      <ul class="menu-items">${rows.map((it) => {
        const desc = I18N.f(it, "desc");
        return `<li class="mi${it.agotado ? " is-out" : ""}">
          <div class="mi-main">
            <div class="mi-top"><span class="mi-name">${hl(it.nombre, q)}</span><span class="mi-dots" aria-hidden="true"></span><span class="mi-price">${priceTxt(it.precio)}</span></div>
            ${desc ? `<p class="mi-desc">${hl(desc, q)}</p>` : ""}
            ${it.tag ? `<span class="mi-tag">${esc(t("tag." + it.tag))}</span>` : ""}
          </div>
          ${addControl(it.id)}
        </li>`;
      }).join("")}</ul>
    </section>`;
  });
  $("#menu-body").innerHTML = html || `<p class="menu-empty">${esc(t("menu.empty", { q: $("#menu-search").value, tel: DATA.negocio.telefono }))}</p>`;
  $("#menu-cats").innerHTML = DATA.menu.map((c) => $(`#cat-${c.id}`)
    ? `<a href="#cat-${c.id}" data-cat="${c.id}">${esc(I18N.f(c, "cat"))}<small>${c.items.filter((i) => !i.oculto).length}</small></a>` : "").join("");
  spyMenu();
  // Llegar desde otra página a una categoría (menu.html#cat-grill)
  if (!renderMenu.jumped && location.hash.startsWith("#cat-")) { renderMenu.jumped = true; const el = $(location.hash); el && requestAnimationFrame(() => el.scrollIntoView()); }
}
let menuObs;
function spyMenu() {
  menuObs && menuObs.disconnect();
  const links = $$("#menu-cats a");
  const set = (id) => links.forEach((a) => {
    const on = a.dataset.cat === id;
    a.classList.toggle("active", on);
    if (on && innerWidth <= 900) $("#menu-cats").scrollTo({ left: a.offsetLeft - 20, behavior: reduceMotion ? "auto" : "smooth" });
  });
  menuObs = new IntersectionObserver((ents) => ents.forEach((en) => en.isIntersecting && set(en.target.id.slice(4))), { rootMargin: "-35% 0px -60% 0px" });
  $$(".menu-cat").forEach((s) => menuObs.observe(s));
  links[0] && links[0].classList.add("active");
}
on("#menu-search", "input", () => {
  renderMenu();
  if (innerWidth <= 900) $("#menu").scrollIntoView({ block: "start" });
});

/* ============ Agenda ============ */
const pad = (n) => String(n).padStart(2, "0");
function evDate(ev) {
  const [y, m, d] = ev.fecha.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12));
}
function icsFor(ev) {
  const [y, m, d] = ev.fecha.split("-"), [hh, mm] = (ev.hora || "20:00").split(":");
  const start = `${y}${m}${d}T${hh}${mm}00`;
  const endMin = Number(hh) * 60 + Number(mm) + 180;
  const endD = new Date(Date.UTC(+y, +m - 1, +d) + Math.floor(endMin / 1440) * 864e5);
  const end = `${endD.getUTCFullYear()}${pad(endD.getUTCMonth() + 1)}${pad(endD.getUTCDate())}T${pad(Math.floor((endMin % 1440) / 60))}${pad(endMin % 60)}00`;
  return { start, end };
}
const TIPO_EN = { "Música en vivo": "Live music", "Deportes": "Sports", "Noche especial": "Special night", "Especial": "Special night", "Fiesta": "Party", "Karaoke": "Karaoke" };
function renderAgenda() {
  const today = nowDR(DATA.negocio.zonaHoraria).iso;
  const evs = (DATA.eventos || []).filter((e) => e.fecha >= today).sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
  const list = $("#agenda-list");
  if (!list) return;
  const limit = Number(list.dataset.limit) || 99, sec = list.closest("section");
  if (list.hasAttribute("data-hide-empty")) sec.hidden = !evs.length;
  if (!evs.length) { list.innerHTML = `<li class="agenda-empty">${esc(t("agenda.empty"))}</li>`; return; }
  evs.splice(limit);
  const loc = I18N.lang === "en" ? "en-US" : "es-DO";
  list.innerHTML = evs.map((ev) => {
    const dt = evDate(ev);
    const wd = new Intl.DateTimeFormat(loc, { weekday: "long", timeZone: "UTC" }).format(dt);
    const mon = new Intl.DateTimeFormat(loc, { month: "short", timeZone: "UTC" }).format(dt).replace(".", "");
    const { start, end } = icsFor(ev);
    const title = I18N.f(ev, "titulo");
    const g = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title + " · La EsQuina")}&dates=${start}/${end}&ctz=${encodeURIComponent(DATA.negocio.zonaHoraria)}&location=${encodeURIComponent(DATA.negocio.direccion + ", " + DATA.negocio.ciudad)}&details=${encodeURIComponent(I18N.f(ev, "desc"))}`;
    return `<li class="ag">
      <div class="ag-date"><b>${dt.getUTCDate()}</b><span>${esc(mon)}</span></div>
      <div class="ag-body">
        <p class="ag-meta">${esc(I18N.lang === "en" ? (ev.tipo_en || TIPO_EN[ev.tipo] || ev.tipo || "") : ev.tipo || "")} · <span class="cap">${esc(wd)}</span> · ${fmt12(toMin(ev.hora || "20:00"))}${ev.ejemplo ? ` <span class="ag-sample">${t("agenda.sample")}</span>` : ""}</p>
        <h3>${esc(title)}</h3>
        ${I18N.f(ev, "desc") ? `<p class="ag-desc">${esc(I18N.f(ev, "desc"))}</p>` : ""}
      </div>
      <div class="ag-cal">
        <a class="btn btn-sm btn-glass" href="${g}" target="_blank" rel="noopener" data-track="calendario">${t("agenda.cal")}</a>
        <button class="btn-text light" type="button" data-ics="${esc(ev.id)}">${t("agenda.ics")}</button>
      </div>
    </li>`;
  }).join("");
}
on("#agenda-list", "click", (e) => {
  const b = e.target.closest("[data-ics]"); if (!b) return;
  const ev = DATA.eventos.find((x) => x.id === b.dataset.ics); if (!ev) return;
  const { start, end } = icsFor(ev);
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//La EsQuina//Agenda//ES", "BEGIN:VEVENT",
    `UID:${ev.id}@laesquinard.com`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART;TZID=${DATA.negocio.zonaHoraria}:${start}`, `DTEND;TZID=${DATA.negocio.zonaHoraria}:${end}`,
    `SUMMARY:${I18N.f(ev, "titulo")} · La EsQuina`, `LOCATION:${DATA.negocio.direccion}\\, ${DATA.negocio.ciudad}`,
    `DESCRIPTION:${I18N.f(ev, "desc")}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  a.download = `la-esquina-${ev.fecha}.ics`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  track("calendario");
});

/* ============ Eventos privados ============ */
on("#event-types", "click", (e) => {
  const b = e.target.closest("[data-evento]"); if (!b) return;
  track("cotizacion_evento", b.dataset.evento);
  openWhatsApp(`¡Hola, La EsQuina! Quiero cotizar un evento.\n\nTipo: ${b.dataset.evento}\nFecha aproximada: \nCantidad de personas: \n\nGracias.`);
});

/* ============ Tarjetas de regalo ============ */
let giftAmount = null;
function initGift() {
  $$("[data-gift-link]").forEach((a) => (a.hidden = !DATA.regalo.activo));
  const sec = $("#regalos");
  if (!sec) return;
  sec.hidden = !DATA.regalo.activo;
  const box = $("#gift-amounts");
  const amounts = DATA.regalo.montos || [];
  if (giftAmount == null) giftAmount = amounts[1] ?? amounts[0] ?? "otro";
  box.innerHTML = amounts.map((m) => `<button type="button" class="chip" data-m="${m}">${money(m)}</button>`).join("")
    + `<button type="button" class="chip" data-m="otro">${t("gift.other")}</button>`;
  syncGift();
}
function syncGift() {
  $$("#gift-amounts .chip").forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.m == giftAmount)));
  const f = $("#gift-form"), other = f.otro;
  other.hidden = giftAmount !== "otro";
  const amt = giftAmount === "otro" ? Number(other.value) || 0 : Number(giftAmount);
  $("#gc-amount").textContent = amt ? money(amt) : "RD$—";
  $("#gc-to").textContent = f.para.value.trim() || "—";
  $("#gc-from").textContent = f.de.value.trim() || "—";
  $("#gc-msg").textContent = f.mensaje.value.trim();
  return amt;
}
on("#gift-amounts", "click", (e) => {
  const c = e.target.closest(".chip"); if (!c) return;
  giftAmount = c.dataset.m === "otro" ? "otro" : Number(c.dataset.m);
  syncGift(); if (giftAmount === "otro") $("#gift-form").otro.focus();
});
on("#gift-form", "input", () => syncGift());
on("#gift-form", "submit", (e) => {
  e.preventDefault();
  const f = e.target, amt = syncGift(), err = $("#g-error");
  const ok = amt >= 500 && f.para.value.trim() && f.de.value.trim();
  err.hidden = !!ok; err.textContent = ok ? "" : t("err.gift");
  if (!ok) return;
  track("tarjeta_regalo", amt);
  openWhatsApp([
    "🎁 ¡Hola, La EsQuina! Quiero comprar una tarjeta de regalo.", "",
    `Monto: ${money(amt)}`, `Para: ${f.para.value.trim()}`, `De: ${f.de.value.trim()}`,
    f.mensaje.value.trim() ? `Mensaje: ${f.mensaje.value.trim()}` : null, "",
    "¿Cómo hago el pago?",
  ].filter((x) => x !== null).join("\n"));
  toast(t("toast.wa"));
});

/* ============ Galería ============ */
let galFilter = null, galVisible = [];
function renderGallery() {
  if (!$("#gallery")) return;
  const grid = $("#gallery"), filter = $("#gal-filter");
  const evs = [...new Set(GALERIA.map((g) => g.evento))];
  filter.innerHTML = [`<button type="button" class="chip" data-f="" aria-pressed="${!galFilter}">${t("gal.all")}</button>`]
    .concat(evs.map((ev) => {
      const g = GALERIA.find((x) => x.evento === ev);
      return `<button type="button" class="chip" data-f="${esc(ev)}" aria-pressed="${galFilter === ev}">${esc(I18N.f(g, "evento"))}</button>`;
    })).join("");
  galVisible = GALERIA.filter((g) => !galFilter || g.evento === galFilter);
  const layout = ["big", "", "", "tall", "", "", "", "big", "", "tall", "", ""];
  grid.innerHTML = galVisible.map((g, i) => `<button type="button" class="g-item ${galFilter ? (i === 0 ? "big" : "") : layout[i % layout.length]}" data-i="${i}" aria-label="${esc(t("gal.zoom", { e: I18N.f(g, "evento") }))}">
      <img src="${FOTO(g.id, g.ext, 800, 800)}" alt="${esc(I18N.f(g, "evento"))} · La EsQuina" loading="lazy" decoding="async">
      <span class="cap">${esc(I18N.f(g, "evento"))}</span></button>`).join("");
}
on("#gal-filter", "click", (e) => {
  const c = e.target.closest(".chip"); if (!c) return;
  galFilter = c.dataset.f || null; renderGallery();
});
(function lightbox() {
  if (!$("#lightbox") || !$("#gallery")) return;
  const lb = $("#lightbox"), img = $("img", lb), cap = $("figcaption", lb);
  let idx = 0, back = null;
  const show = (i) => {
    idx = (i + galVisible.length) % galVisible.length;
    const g = galVisible[idx];
    img.src = FOTO_GRANDE(g.id, g.ext); img.alt = I18N.f(g, "evento");
    cap.textContent = `${I18N.f(g, "evento")} · ${idx + 1} / ${galVisible.length}`;
  };
  on("#gallery", "click", (e) => {
    const b = e.target.closest(".g-item"); if (!b) return;
    back = b; show(+b.dataset.i); lb.hidden = false; document.body.style.overflow = "hidden"; $(".lb-close", lb).focus();
  });
  const close = () => { lb.hidden = true; img.src = ""; document.body.style.overflow = ""; back && back.focus(); };
  $(".lb-close", lb).addEventListener("click", close);
  $(".lb-prev", lb).addEventListener("click", () => show(idx - 1));
  $(".lb-next", lb).addEventListener("click", () => show(idx + 1));
  lb.addEventListener("click", (e) => { if (e.target === lb) close(); });
  let sx = null;
  lb.addEventListener("touchstart", (e) => (sx = e.touches[0].clientX), { passive: true });
  lb.addEventListener("touchend", (e) => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1)); sx = null; });
  document.addEventListener("keydown", (e) => {
    if (lb.hidden) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowRight") show(idx + 1);
    if (e.key === "ArrowLeft") show(idx - 1);
    if (e.key === "Tab") trapFocus(lb, e);
  });
})();

/* ============ Header, navegación, idioma, revelado ============ */
(function chrome() {
  const hdr = $(".hdr"), drawer = $("#drawer-nav"), burger = $(".burger");
  const onScroll = () => hdr.classList.toggle("solid", scrollY > 40 || !drawer.hidden);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  const setNav = (open) => { burger.setAttribute("aria-expanded", String(open)); drawer.hidden = !open; onScroll(); };
  burger.addEventListener("click", () => setNav(drawer.hidden));
  drawer.addEventListener("click", (e) => { if (e.target.closest("a")) setNav(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !drawer.hidden) setNav(false); });

  // Marca la página actual en la navegación.
  const page = (location.pathname.split("/").pop() || "index.html").replace(/\.html$/, "") || "index";
  $$(".nav a, .drawer-nav a").forEach((a) => {
    const target = a.getAttribute("href").split("#")[0].replace(/\.html$/, "");
    if (target === page && !a.getAttribute("href").includes("#")) a.setAttribute("aria-current", "page");
  });

  $$("[data-lang-toggle]").forEach((b) => b.addEventListener("click", () => {
    I18N.set(I18N.lang === "es" ? "en" : "es"); track("idioma_" + I18N.lang);
  }));
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-track]"); if (a) track(a.dataset.track);
    if (e.target.closest("a[href^='tel:']")) track("llamada");
    if (e.target.closest("a[data-wa]")) track("whatsapp_directo");
  });
  if ($("#year")) $("#year").textContent = new Date().getFullYear();

  if (!reduceMotion && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    }), { rootMargin: "0px 0px -10% 0px" });
    $$(".sec-head, .promo,.story > *, .events-copy, .events-media, .visit > *, .guide-in, .ftr-top, .gift > *").forEach((el) => { el.classList.add("rv"); io.observe(el); });
  }
})();

/* ============ Modo "en el local" ============ */
(function localMode() {
  if (!EN_LOCAL) return;
  document.documentElement.classList.add("en-local");
  // Los botones de pedir pasan a abrir la carta.
  $$('[data-i18n="hdr.order"], [data-i18n="hero.order"]').forEach((a) => { a.href = "carta.html"; a.dataset.i18n = "local.menu"; });
  $$('.dock-main').forEach((a) => { a.href = "carta.html"; const s = $("span", a); if (s) s.dataset.i18n = "local.dock"; });
  ["cart", "cart-pill", "term"].forEach((id) => { const el = document.getElementById(id); if (el) el.remove(); });
  const wrap = $("#menu .wrap");
  if (wrap) wrap.insertAdjacentHTML("afterbegin", `<div class="local-bar" role="status">
    <p data-i18n="local.bar"></p>
    <span><span data-i18n="local.out"></span> <button type="button" class="btn-text" id="local-out" data-i18n="local.outBtn"></button></span></div>`);
  on("#local-out", "click", () => { Local.clear(); track("salir_modo_local"); location.reload(); });
})();

/* ============ Render general ============ */
function renderAll() {
  indexItems();
  I18N.apply();
  renderContact(); renderNotice(); renderSignature(); renderMenu(); renderAgenda();
  initGift(); renderGallery(); initOrderForm(); renderStatus();
}
I18N.init();
renderAll();
track("visita");
setInterval(renderStatus, 60_000);
window.addEventListener("esquina:lang", renderAll);
// Si el dueño cambia algo en el panel (otra pestaña), el sitio se actualiza solo.
Store.onChange(() => { DATA = Store.load(); renderAll(); });
})();
