/* =====================================================================
   La EsQuina · núcleo compartido (sitio, carta QR y panel)
   - Store: dónde se guardan los datos. Hoy: este navegador (localStorage).
     Para Supabase: reemplazar Store.load / Store.save por llamadas a la
     tabla `sitio` (una fila JSON) o a tablas `menu_items`, `eventos`, etc.
   - I18N: textos en español e inglés.
   - Utilidades de horario (hora de República Dominicana) y estadísticas.
   ===================================================================== */
(function (w) {
"use strict";

const clone = (o) => JSON.parse(JSON.stringify(o));
const STORE_KEY = "esquina-datos-v2";

const Store = {
  load() {
    const base = clone(DEFAULTS);
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY));
      if (saved && saved.version === base.version) return Object.assign(base, saved);
    } catch {}
    return base;
  },
  save(data) {
    data.version = DEFAULTS.version;
    data.actualizado = new Date().toISOString();
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
    w.dispatchEvent(new CustomEvent("esquina:datos"));
  },
  reset() { localStorage.removeItem(STORE_KEY); w.dispatchEvent(new CustomEvent("esquina:datos")); },
  hasChanges() { return !!localStorage.getItem(STORE_KEY); },
  onChange(cb) {
    w.addEventListener("esquina:datos", cb);
    w.addEventListener("storage", (e) => { if (e.key === STORE_KEY) cb(); });
  },
};

/* ---------------- Utilidades ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = (n) => "RD$" + Number(n).toLocaleString("en-US");
const toMin = (hhmm) => { const [h, m] = String(hhmm).split(":").map(Number); return h * 60 + (m || 0); };
function fmt12(min) {
  min = ((min % 1440) + 1440) % 1440;
  const h = Math.floor(min / 60), m = min % 60;
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}
function nowDR(tz = "America/Santo_Domingo") {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
    timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false, weekday: "short",
  }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return {
    y: +p.year, mo: +p.month, d: +p.day,
    iso: `${p.year}-${p.month}-${p.day}`,
    dow: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday),
    min: (Number(p.hour) % 24) * 60 + Number(p.minute),
  };
}
function shiftFor(horario, dow) {
  const h = horario[dow];
  if (!h) return null;
  const o = toMin(h[0]); let c = toMin(h[1]);
  if (c <= o) c += 1440;
  return { o, c };
}
/* Estado del local ahora mismo. */
function openState(data) {
  const n = nowDR(data.negocio.zonaHoraria);
  const today = shiftFor(data.horario, n.dow);
  const yest = shiftFor(data.horario, (n.dow + 6) % 7);
  if (yest && yest.c > 1440 && n.min < yest.c - 1440) return { open: true, closesAt: yest.c, minsLeft: yest.c - 1440 - n.min };
  if (today && n.min >= today.o && n.min < today.c) return { open: true, closesAt: today.c, minsLeft: today.c - n.min };
  if (today && n.min < today.o) return { open: false, opensAt: today.o, dayOffset: 0 };
  for (let i = 1; i <= 7; i++) {
    const s = shiftFor(data.horario, (n.dow + i) % 7);
    if (s) return { open: false, opensAt: s.o, dayOffset: i, dow: (n.dow + i) % 7 };
  }
  return { open: false };
}

/* ---------------- Idiomas ---------------- */
const DICT = {
es: {
  "nav.menu": "Menú", "nav.agenda": "Agenda", "nav.eventos": "Eventos", "nav.regalos": "Regalos", "nav.galeria": "Galería", "nav.ubicacion": "Ubicación",
  "nav.celebra": "Celebraciones", "nav.nosotros": "Nosotros", "nav.inicio": "Inicio", "lang.short": "EN", "sig.order": "Pedir →",
  "cel.kicker": "Celebra con nosotros", "cel.h": "Para los días que merecen algo más.",
  "cel.evH": "Cumpleaños, empresas y grupos", "cel.evP": "Cotiza tu evento en un minuto por WhatsApp →",
  "cel.giftH": "Regala una noche en la esquina", "cel.giftP": "Tarjetas de regalo desde RD$1,000 →",
  "page.menuLead": "Arma tu pedido y envíalo por WhatsApp. Precios en RD$, no incluyen impuestos.",
  "page.celK": "Celebraciones", "page.celH": "Celebra en la esquina.", "page.celLead": "Tarjetas de regalo y eventos privados para tus fechas especiales.",
  "page.nosK": "Nosotros", "page.nosH": "Nueve años en la misma esquina.", "page.nosLead": "Nuestra historia, nuestras noches y todo lo que necesitas para visitar Constanza.",
  "agenda.h2": "Esta semana en la esquina.",
  "local.menu": "Ver el menú", "local.dock": "Menú", "local.bar": "Estás en La EsQuina: pídele a tu mesero.", "local.out": "¿Pedido para llevar?", "local.outBtn": "Pedir en línea",
  "mesa.hi": "Bienvenido a la esquina.", "mesa.table": "Mesa {m}", "mesa.sub": "Todo lo que necesitas desde tu mesa.",
  "mesa.menu": "Ver el menú", "mesa.menuS": "Precios y platos del día",
  "mesa.wifi": "Wi‑Fi", "mesa.wifiNet": "Red", "mesa.wifiPass": "Contraseña", "mesa.wifiCopy": "Copiar contraseña", "mesa.wifiCopied": "Contraseña copiada", "mesa.wifiAsk": "Pídela a tu mesero", "mesa.wifiOpen": "Red abierta, sin contraseña",
  "mesa.review": "Déjanos tu reseña", "mesa.reviewS": "Nos ayuda muchísimo en Google",
  "mesa.ig": "Síguenos en Instagram", "mesa.site": "Ver el sitio completo",
  "mesa.call": "¿Necesitas algo?", "mesa.callBtn": "Llamar al mesero", "mesa.billBtn": "Pedir la cuenta",
  "mesa.callSent": "Avisamos al equipo", "mesa.callSentS": "Un mesero viene enseguida.", "mesa.billSent": "Pediste la cuenta", "mesa.callOn": "{w} viene en camino", "mesa.callOnS": "Ya tomó tu aviso.",
  "mesa.callDone": "¡Listo! Gracias por avisar.", "mesa.callCancel": "Cancelar aviso", "mesa.callErr": "No pudimos avisar. Inténtalo de nuevo.",
  "hdr.order": "Pedir en línea", "hdr.navopen": "Abrir navegación",
  "status.open": "Abierto ahora", "status.closed": "Cerrado ahora",
  "status.closes": "Abierto ahora · cierra a las {t}", "status.opens": "Cerrado · abre {d} a las {t}",
  "day.0": "hoy", "day.1": "mañana", "dow": ["el domingo", "el lunes", "el martes", "el miércoles", "el jueves", "el viernes", "el sábado"],
  "hero.kicker": "Gastrobar · Constanza, República Dominicana", "hero.t1": "Pasa por", "hero.t2": "la esquina.",
  "hero.lead": "Parrilla, cortes Angus importados y tapas en el corazón de Constanza. Nueve años siendo el punto de encuentro del pueblo.",
  "hero.order": "Pedir en línea", "hero.dir": "Cómo llegar",
  "bar.today": "Hoy", "bar.where": "Dónde", "bar.call": "Llámanos",
  "story.kicker": "Nuestra historia", "story.h": "De un sueño familiar a un ícono de Constanza.",
  "story.big": "Aquí se celebra un cumpleaños, se ve el juego, se cierra un negocio o simplemente se cena bien después de un día en la montaña.",
  "story.p": "Cocinamos a la parrilla, servimos cortes Angus importados y mantenemos los sabores de casa, como el caldo montañez y el mofongo. Lo demás lo pone la gente.",
  "stat.1": "años en la misma esquina", "stat.2": "días a la semana", "stat.3": "horas de cocina abierta",
  "pod.small": "Podcast", "pod.b": "Escucha la historia completa", "pod.s": "Ver en YouTube ↗",
  "sig.kicker": "Lo que más se pide", "sig.h": "Para empezar por lo bueno.", "sig.all": "Ver el menú completo →",
  "menu.kicker": "La carta", "menu.h": "Menú",
  "menu.note": "Toca <b>+</b> para armar tu pedido y envíalo por WhatsApp. Precios en RD$, no incluyen impuestos.",
  "menu.search": "Buscar: churrasco, mofongo…", "menu.searchLabel": "Buscar en el menú",
  "menu.empty": "No encontramos “{q}”. Prueba con otra palabra o pregúntanos al {tel}.",
  "item.soldout": "Agotado hoy", "item.ask": "Consultar", "item.add": "Agregar {n} al pedido", "item.dec": "Quitar uno de {n}", "item.inc": "Agregar otro {n}",
  "tag.Destacado": "Destacado", "tag.Más popular": "Más popular", "tag.Nuevo": "Nuevo", "tag.Picante": "Picante",
  "agenda.kicker": "Agenda", "agenda.h": "Lo que viene en la esquina.",
  "agenda.empty": "Pronto anunciamos nuevos eventos. Síguenos en Instagram para enterarte primero.",
  "agenda.cal": "Agregar al calendario", "agenda.ics": "Apple / Outlook", "agenda.sample": "Ejemplo",
  "ev.kicker": "Eventos privados", "ev.h": "Tu celebración, en nuestra esquina.",
  "ev.lead": "Cumpleaños, aniversarios, cenas de empresa o la despedida de alguien especial. Nos encargamos de la comida, la bebida y el ambiente.",
  "ev.t1": "Cumpleaños", "ev.d1": "Mesa decorada y postre para el homenajeado",
  "ev.t2": "Empresas", "ev.d2": "Cenas de equipo, reuniones y cierres de año",
  "ev.t3": "Aniversarios", "ev.d3": "Cena especial para dos o para toda la familia",
  "ev.t4": "Grupos grandes", "ev.d4": "Parrilladas mixtas para 6 personas o más",
  "ev.fine": "Elige un tipo de evento y te enviamos una cotización por WhatsApp.",
  "gift.kicker": "Tarjetas de regalo", "gift.h": "Regala una noche en la esquina.",
  "gift.lead": "El regalo perfecto para cumpleaños, aniversarios o para agradecer a alguien. Tú eliges el monto; nosotros la preparamos.",
  "gift.amount": "Monto", "gift.other": "Otro", "gift.otherPh": "Monto en RD$", "gift.to": "Para", "gift.toPh": "Nombre de quien la recibe",
  "gift.from": "De", "gift.fromPh": "Tu nombre", "gift.msg": "Mensaje (opcional)", "gift.msgPh": "¡Feliz cumpleaños! Disfrútalo…",
  "gift.send": "Pedir tarjeta por WhatsApp", "gift.fine": "Coordinamos el pago contigo y te enviamos la tarjeta digital lista para regalar.",
  "gift.card": "Tarjeta de regalo", "gift.cardTo": "Para", "gift.cardFrom": "De",
  "gal.kicker": "Galería", "gal.h": "Noches que se quedan.", "gal.all": "Todas", "gal.more": "Más momentos en Instagram @{ig} ↗", "gal.zoom": "Ampliar foto: {e}",
  "guide.h": "¿Primera vez en Constanza?", "guide.p": "Descarga gratis nuestra guía turística: miradores, rutas y lo que no te puedes perder en el valle.", "guide.btn": "Descargar la guía ↓",
  "visit.kicker": "Visítanos", "visit.h": "Te esperamos en la esquina.",
  "visit.addr": "Dirección", "visit.hours": "Horario", "visit.phone": "Teléfono", "visit.ig": "Instagram",
  "visit.dir": "Cómo llegar", "visit.review": "★ Déjanos tu reseña",
  "hours.all": "Lunes a domingo", "days": ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"], "hours.closed": "Cerrado",
  "ftr.visit": "Visítanos", "ftr.hours": "Horario", "ftr.contact": "Contacto", "ftr.big": "Pasa por la esquina.", "ftr.rights": "Todos los derechos reservados.", "ftr.top": "Volver arriba ↑", "ftr.carta": "Carta QR",
  "dock.call": "Llamar", "dock.wa": "WhatsApp", "dock.order": "Pedir", "dock.go": "Llegar",
  "cart.view": "Ver tu pedido", "cart.title": "Tu pedido", "cart.close": "Cerrar pedido",
  "cart.empty": "Todavía no has agregado nada. Toca <b>+</b> en cualquier plato del menú.",
  "cart.pickup": "Para recoger", "cart.delivery": "Delivery", "cart.type": "Tipo de pedido",
  "cart.name": "Nombre", "cart.zone": "Zona de entrega", "cart.addr": "Dirección de entrega", "cart.addrPh": "Calle, número y una referencia",
  "cart.note": "Nota para la cocina (opcional)", "cart.notePh": "Sin cebolla, salsa aparte…",
  "cart.subtotal": "Subtotal", "cart.fee": "Envío", "cart.feeTbd": "Por confirmar", "cart.total": "Total",
  "cart.fine": "Impuestos se confirman por WhatsApp.", "cart.send": "Enviar pedido por WhatsApp", "cart.clear": "Vaciar pedido",
  "cart.eta": "Listo en aprox. {t}", "cart.min": "El mínimo para delivery es {m}. Te faltan {f}.",
  "cart.closed": "Ahora estamos cerrados. Recibimos pedidos {when}.", "cart.last": "Ya cerramos la cocina para pedidos en línea por hoy. Recibimos pedidos {when}.",
  "cart.off": "Los pedidos en línea están pausados por ahora. Llámanos al {tel}.", "cart.unpriced": "+ artículos por confirmar", "cart.each": "c/u",
  "err.name": "Escribe tu nombre para el pedido.", "err.addr": "Escribe la dirección de entrega.", "err.zone": "Elige tu zona de entrega.",
  "err.gift": "Completa el monto y los nombres.",
  "toast.added": "Agregado: {n}", "toast.wa": "Abriendo WhatsApp…", "toast.cleared": "Pedido vacío",
  "term.title": "¿Cómo quieres tu {n}?", "term.note": "Indicaciones (opcional)", "term.notePh": "Sin sal, salsa aparte…", "term.add": "Agregar al pedido", "term.cancel": "Cancelar",
  "term.opts": ["Rojo", "Medio rojo", "Término medio", "Tres cuartos", "Bien cocido"],
  "lang.switch": "English", "lang.label": "Cambiar idioma a inglés",
  "carta.title": "Carta", "carta.order": "¿Quieres pedir para llevar? Hazlo en línea →",
},
en: {
  "nav.menu": "Menu", "nav.agenda": "What's on", "nav.eventos": "Events", "nav.regalos": "Gift cards", "nav.galeria": "Gallery", "nav.ubicacion": "Location",
  "nav.celebra": "Celebrations", "nav.nosotros": "About us", "nav.inicio": "Home", "lang.short": "ES", "sig.order": "Order →",
  "cel.kicker": "Celebrate with us", "cel.h": "For the days that deserve something more.",
  "cel.evH": "Birthdays, companies and groups", "cel.evP": "Get a quote in a minute on WhatsApp →",
  "cel.giftH": "Give a night at the corner", "cel.giftP": "Gift cards from RD$1,000 →",
  "page.menuLead": "Build your order and send it on WhatsApp. Prices in RD$, taxes not included.",
  "page.celK": "Celebrations", "page.celH": "Celebrate at the corner.", "page.celLead": "Gift cards and private events for your special dates.",
  "page.nosK": "About us", "page.nosH": "Nine years on the same corner.", "page.nosLead": "Our story, our nights and everything you need to visit Constanza.",
  "agenda.h2": "Coming up at the corner.",
  "local.menu": "See the menu", "local.dock": "Menu", "local.bar": "You're at La EsQuina: just ask your server.", "local.out": "Ordering takeout?", "local.outBtn": "Order online",
  "mesa.hi": "Welcome to the corner.", "mesa.table": "Table {m}", "mesa.sub": "Everything you need from your table.",
  "mesa.menu": "See the menu", "mesa.menuS": "Today's dishes and prices",
  "mesa.wifi": "Wi‑Fi", "mesa.wifiNet": "Network", "mesa.wifiPass": "Password", "mesa.wifiCopy": "Copy password", "mesa.wifiCopied": "Password copied", "mesa.wifiAsk": "Ask your server", "mesa.wifiOpen": "Open network, no password",
  "mesa.review": "Leave us a review", "mesa.reviewS": "It helps us a lot on Google",
  "mesa.ig": "Follow us on Instagram", "mesa.site": "See the full website",
  "mesa.call": "Need anything?", "mesa.callBtn": "Call a server", "mesa.billBtn": "Ask for the bill",
  "mesa.callSent": "We let the team know", "mesa.callSentS": "A server will be right with you.", "mesa.billSent": "You asked for the bill", "mesa.callOn": "{w} is on the way", "mesa.callOnS": "Your request was picked up.",
  "mesa.callDone": "All set! Thanks for letting us know.", "mesa.callCancel": "Cancel request", "mesa.callErr": "We couldn't reach the team. Please try again.",
  "hdr.order": "Order online", "hdr.navopen": "Open navigation",
  "status.open": "Open now", "status.closed": "Closed now",
  "status.closes": "Open now · closes at {t}", "status.opens": "Closed · opens {d} at {t}",
  "day.0": "today", "day.1": "tomorrow", "dow": ["on Sunday", "on Monday", "on Tuesday", "on Wednesday", "on Thursday", "on Friday", "on Saturday"],
  "hero.kicker": "Gastrobar · Constanza, Dominican Republic", "hero.t1": "Come by", "hero.t2": "the corner.",
  "hero.lead": "Grill, imported Angus cuts and tapas in the heart of Constanza. For nine years, the town's favorite meeting point.",
  "hero.order": "Order online", "hero.dir": "Get directions",
  "bar.today": "Today", "bar.where": "Where", "bar.call": "Call us",
  "story.kicker": "Our story", "story.h": "From a family dream to a Constanza icon.",
  "story.big": "This is where birthdays are celebrated, games are watched, deals are closed, or you simply eat well after a day in the mountains.",
  "story.p": "We cook over the grill, serve imported Angus cuts and keep the flavors of home, like caldo montañez and mofongo. The people bring the rest.",
  "stat.1": "years on the same corner", "stat.2": "days a week", "stat.3": "hours of open kitchen",
  "pod.small": "Podcast", "pod.b": "Hear the full story", "pod.s": "Watch on YouTube ↗",
  "sig.kicker": "Most ordered", "sig.h": "Start with the good stuff.", "sig.all": "See the full menu →",
  "menu.kicker": "The menu", "menu.h": "Menu",
  "menu.note": "Tap <b>+</b> to build your order and send it via WhatsApp. Prices in Dominican pesos, taxes not included.",
  "menu.search": "Search: steak, mofongo…", "menu.searchLabel": "Search the menu",
  "menu.empty": "No results for “{q}”. Try another word or call us at {tel}.",
  "item.soldout": "Sold out today", "item.ask": "Ask", "item.add": "Add {n} to order", "item.dec": "Remove one {n}", "item.inc": "Add another {n}",
  "tag.Destacado": "Featured", "tag.Más popular": "Most popular", "tag.Nuevo": "New", "tag.Picante": "Spicy",
  "agenda.kicker": "What's on", "agenda.h": "Coming up at the corner.",
  "agenda.empty": "New events coming soon. Follow us on Instagram to hear first.",
  "agenda.cal": "Add to calendar", "agenda.ics": "Apple / Outlook", "agenda.sample": "Sample",
  "ev.kicker": "Private events", "ev.h": "Your celebration, at our corner.",
  "ev.lead": "Birthdays, anniversaries, company dinners or a farewell for someone special. We take care of the food, drinks and atmosphere.",
  "ev.t1": "Birthdays", "ev.d1": "Decorated table and dessert for the guest of honor",
  "ev.t2": "Companies", "ev.d2": "Team dinners, meetings and year-end parties",
  "ev.t3": "Anniversaries", "ev.d3": "A special dinner for two or the whole family",
  "ev.t4": "Large groups", "ev.d4": "Mixed grill platters for 6 people or more",
  "ev.fine": "Pick an event type and we'll send you a quote via WhatsApp.",
  "gift.kicker": "Gift cards", "gift.h": "Give a night at the corner.",
  "gift.lead": "The perfect gift for birthdays, anniversaries or to say thanks. You choose the amount; we prepare it.",
  "gift.amount": "Amount", "gift.other": "Other", "gift.otherPh": "Amount in RD$", "gift.to": "To", "gift.toPh": "Recipient's name",
  "gift.from": "From", "gift.fromPh": "Your name", "gift.msg": "Message (optional)", "gift.msgPh": "Happy birthday! Enjoy…",
  "gift.send": "Request gift card via WhatsApp", "gift.fine": "We'll arrange payment with you and send the digital card ready to give.",
  "gift.card": "Gift card", "gift.cardTo": "To", "gift.cardFrom": "From",
  "gal.kicker": "Gallery", "gal.h": "Nights that stay with you.", "gal.all": "All", "gal.more": "More moments on Instagram @{ig} ↗", "gal.zoom": "Enlarge photo: {e}",
  "guide.h": "First time in Constanza?", "guide.p": "Download our free travel guide: viewpoints, routes and what you can't miss in the valley.", "guide.btn": "Download the guide ↓",
  "visit.kicker": "Visit us", "visit.h": "See you at the corner.",
  "visit.addr": "Address", "visit.hours": "Hours", "visit.phone": "Phone", "visit.ig": "Instagram",
  "visit.dir": "Get directions", "visit.review": "★ Leave us a review",
  "hours.all": "Monday to Sunday", "days": ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], "hours.closed": "Closed",
  "ftr.visit": "Visit us", "ftr.hours": "Hours", "ftr.contact": "Contact", "ftr.big": "Come by the corner.", "ftr.rights": "All rights reserved.", "ftr.top": "Back to top ↑", "ftr.carta": "QR menu",
  "dock.call": "Call", "dock.wa": "WhatsApp", "dock.order": "Order", "dock.go": "Directions",
  "cart.view": "View your order", "cart.title": "Your order", "cart.close": "Close order",
  "cart.empty": "Nothing here yet. Tap <b>+</b> on any dish in the menu.",
  "cart.pickup": "Pickup", "cart.delivery": "Delivery", "cart.type": "Order type",
  "cart.name": "Name", "cart.zone": "Delivery area", "cart.addr": "Delivery address", "cart.addrPh": "Street, number and a landmark",
  "cart.note": "Note for the kitchen (optional)", "cart.notePh": "No onions, sauce on the side…",
  "cart.subtotal": "Subtotal", "cart.fee": "Delivery", "cart.feeTbd": "To be confirmed", "cart.total": "Total",
  "cart.fine": "Taxes are confirmed via WhatsApp.", "cart.send": "Send order via WhatsApp", "cart.clear": "Clear order",
  "cart.eta": "Ready in about {t}", "cart.min": "Delivery minimum is {m}. Add {f} more.",
  "cart.closed": "We're closed right now. We take orders {when}.", "cart.last": "Online orders are closed for today. We take orders {when}.",
  "cart.off": "Online ordering is paused for now. Call us at {tel}.", "cart.unpriced": "+ items to be confirmed", "cart.each": "each",
  "err.name": "Please enter your name.", "err.addr": "Please enter the delivery address.", "err.zone": "Please choose your delivery area.",
  "err.gift": "Please fill in the amount and names.",
  "toast.added": "Added: {n}", "toast.wa": "Opening WhatsApp…", "toast.cleared": "Order cleared",
  "term.title": "How would you like your {n}?", "term.note": "Special requests (optional)", "term.notePh": "No salt, sauce on the side…", "term.add": "Add to order", "term.cancel": "Cancel",
  "term.opts": ["Rare", "Medium rare", "Medium", "Medium well", "Well done"],
  "lang.switch": "Español", "lang.label": "Switch language to Spanish",
  "carta.title": "Menu", "carta.order": "Want takeout? Order online →",
},
};
const TERM_ES = DICT.es["term.opts"];

const I18N = {
  lang: "es",
  init() {
    const q = new URLSearchParams(location.search).get("lang");
    let saved = null; try { saved = localStorage.getItem("esquina-lang"); } catch {}
    // Prioridad: ?lang= en la URL → elección manual guardada → idioma del teléfono/navegador.
    this.lang = q === "en" || q === "es" ? q : saved === "en" || saved === "es" ? saved : this.detect();
    document.documentElement.lang = this.lang;
  },
  // Idioma del dispositivo: español → es; inglés o cualquier otro idioma (turistas) → en.
  detect() {
    const langs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "es"]).map((x) => String(x).toLowerCase());
    for (const l of langs) {
      if (l.startsWith("es")) return "es";
      if (l.startsWith("en")) return "en";
    }
    return langs.length && langs[0] ? "en" : "es";
  },
  set(l) {
    this.lang = l; try { localStorage.setItem("esquina-lang", l); } catch {}
    document.documentElement.lang = l;
    this.apply();
    w.dispatchEvent(new CustomEvent("esquina:lang"));
  },
  t(key, vars) {
    let s = (DICT[this.lang] && DICT[this.lang][key]) ?? DICT.es[key] ?? key;
    if (vars && typeof s === "string") s = s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
    return s;
  },
  /* Campo traducible de un objeto de datos: obj.desc / obj.desc_en */
  f(obj, field) { return (this.lang === "en" && obj[field + "_en"]) || obj[field] || ""; },
  apply(root = document) {
    $$("[data-i18n]", root).forEach((el) => (el.textContent = this.t(el.dataset.i18n)));
    $$("[data-i18n-html]", root).forEach((el) => (el.innerHTML = this.t(el.dataset.i18nHtml)));
    $$("[data-i18n-ph]", root).forEach((el) => (el.placeholder = this.t(el.dataset.i18nPh)));
    $$("[data-i18n-aria]", root).forEach((el) => el.setAttribute("aria-label", this.t(el.dataset.i18nAria)));
  },
};

/* Texto del estado del local. */
function statusText(data) {
  const s = openState(data), t = I18N.t.bind(I18N);
  if (s.open) return { open: true, short: t("status.open"), long: t("status.closes", { t: fmt12(s.closesAt) }) };
  if (s.opensAt == null) return { open: false, short: t("status.closed"), long: t("status.closed") };
  const d = s.dayOffset <= 1 ? t("day." + s.dayOffset) : t("dow")[s.dow];
  return { open: false, short: t("status.closed"), long: t("status.opens", { d, t: fmt12(s.opensAt) }) };
}

/* ---------------- Estadísticas (demo) ----------------
   Hoy se cuentan en este navegador. Con Supabase, `track` hará un insert
   en la tabla `eventos_sitio` y el panel mostrará los totales reales. */
const STATS_KEY = "esquina-stats-v1";
function track(evt, info) {
  try {
    const st = JSON.parse(localStorage.getItem(STATS_KEY) || "{}");
    const day = nowDR().iso;
    st[evt] = st[evt] || { total: 0, dias: {} };
    st[evt].total++; st[evt].dias[day] = (st[evt].dias[day] || 0) + 1;
    if (evt === "pedido_enviado" && info) {
      st._pedidos = (st._pedidos || []).slice(-49);
      st._pedidos.push({ ...info, fecha: new Date().toISOString() });
    }
    if (evt === "plato_agregado" && info) {
      st._platos = st._platos || {};
      st._platos[info] = (st._platos[info] || 0) + 1;
    }
    localStorage.setItem(STATS_KEY, JSON.stringify(st));
  } catch {}
  if (w.ESQ_TRACK) w.ESQ_TRACK(evt, info); // gancho para Supabase / analítica
}
const Stats = {
  get() { try { return JSON.parse(localStorage.getItem(STATS_KEY) || "{}"); } catch { return {}; } },
  reset() { localStorage.removeItem(STATS_KEY); },
};

function toast(msg) {
  const t = $("#toast"); if (!t) return;
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 2400);
}

/* ---------------- Modo "en el local" ----------------
   Se activa al escanear el QR de la mesa (mesa.html). Dura 4 horas: mientras tanto
   el sitio muestra "Menú" en lugar de "Pedir" y no ofrece el carrito. */
const LOCAL_KEY = "esquina-en-local";
const Local = {
  HORAS: 4,
  set(mesa) { try { localStorage.setItem(LOCAL_KEY, JSON.stringify({ t: Date.now(), mesa: mesa || "" })); } catch {} },
  get() {
    try {
      const v = JSON.parse(localStorage.getItem(LOCAL_KEY));
      if (v && Date.now() - v.t < this.HORAS * 36e5) return v;
    } catch {}
    return null;
  },
  active() { return !!this.get(); },
  clear() { try { localStorage.removeItem(LOCAL_KEY); } catch {} },
};

w.ESQ = { Store, I18N, Stats, Local, track, toast, $, $$, esc, money, toMin, fmt12, nowDR, openState, statusText, clone, TERM_ES };
})(window);
