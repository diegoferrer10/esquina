/* =====================================================================
   LA ESQUINA · DATOS ORIGINALES DEL SITIO
   Estos son los valores de fábrica. Lo que se cambie desde el panel
   (admin.html) se guarda aparte y tiene prioridad sobre este archivo.
   Cuando se conecte Supabase, estos datos se cargan una vez a la base.
   ===================================================================== */

const DEFAULTS = {
  version: 2,

  negocio: {
    nombre: "La EsQuina Gastrobar",
    telefono: "809-539-1711",
    // Número que recibe los pedidos por WhatsApp (solo dígitos, con 1 delante).
    // ⚠ CONFIRMAR: se asumió el mismo número del teléfono.
    whatsapp: "18095391711",
    instagram: "laesquinard",
    direccion: "C. Miguel Andrés Abréu, esquina Calle 27 de Febrero",
    ciudad: "Constanza, La Vega",
    mapa: "https://maps.app.goo.gl/XFKtuhLV4tUxcz1J7",
    podcast: "https://www.youtube.com/watch?v=xJbzHdjdutA",
    guia: "https://drive.google.com/file/d/1oEy5JtO3U1RZNZ7dLVjlcfKPFLmz2pri/view",
    zonaHoraria: "America/Santo_Domingo",
    sitio: "https://www.laesquinard.com",
    // Enlace directo para dejar reseña (Perfil de Empresa de Google → "Pedir reseñas").
    // Si está vacío se usa el enlace de Google Maps.
    resena: "",
  },
  // Página de las mesas (QR): Wi‑Fi para clientes. ⚠ Ejemplo: poner la red y la clave reales en el panel.
  wifi: { activo: true, red: "LaEsquina-Clientes", clave: "" },

  // Horario por día (0 = domingo … 6 = sábado). "24:00" = medianoche. null = cerrado.
  horario: {
    0: ["12:00", "24:00"], 1: ["12:00", "24:00"], 2: ["12:00", "24:00"],
    3: ["12:00", "24:00"], 4: ["12:00", "24:00"], 5: ["12:00", "24:00"],
    6: ["12:00", "24:00"],
  },

  pedidos: {
    activos: true,
    recoger: true,
    delivery: true,
    minimoDelivery: 500,          // RD$ mínimo para delivery (0 = sin mínimo)
    ultimoPedidoMin: 30,          // dejar de recibir pedidos X minutos antes de cerrar
    tiempoRecoger: "20–30 min",
    tiempoDelivery: "35–50 min",
    // ⚠ EJEMPLO: zonas y costos para que el dueño los ajuste en el panel.
    zonas: [
      { id: "z1", nombre: "Centro de Constanza", costo: 100 },
      { id: "z2", nombre: "Alrededores del centro", costo: 150 },
      { id: "z3", nombre: "Otra zona (te confirmamos el costo)", costo: null },
    ],
  },

  aviso: {
    activo: true,
    texto: "Pide en línea y recoge sin esperar · Abierto todos los días de 12 pm a 12 am",
    texto_en: "Order online and skip the wait · Open daily from 12 pm to 12 am",
  },

  // Agenda de eventos. ⚠ EJEMPLOS: reemplazar desde el panel por eventos reales.
  eventos: [
    { id: "e1", titulo: "Noche de música en vivo", titulo_en: "Live music night", fecha: "2026-12-11", hora: "21:00",
      tipo: "Música en vivo", desc: "Ven con tu gente: buena música, parrilla y tragos.", desc_en: "Bring your crew: great music, grill and drinks.", ejemplo: true },
    { id: "e2", titulo: "Partido en pantalla grande", titulo_en: "Big-screen game night", fecha: "2026-12-13", hora: "16:00",
      tipo: "Deportes", desc: "Vive el juego en la esquina con alitas y cerveza fría.", desc_en: "Watch the game at the corner with cold beer.", ejemplo: true },
    { id: "e3", titulo: "Cena de Nochebuena", titulo_en: "Christmas Eve dinner", fecha: "2026-12-24", hora: "19:00",
      tipo: "Especial", desc: "Celebra la Nochebuena en familia en La EsQuina.", desc_en: "Celebrate Christmas Eve with family at La EsQuina.", ejemplo: true },
  ],

  regalo: {
    activo: true,
    montos: [1000, 2000, 3000, 5000],
  },

  // Menú (fuente: menú oficial de La Esquina).
  // opciones: "termino" → al pedir se pregunta el término de la carne.
  menu: [
    { id: "entradas", cat: "Entradas", cat_en: "Starters", items: [
      { id: "croq-duende", nombre: "Croquetas Duende", precio: 180, desc: "Queso y espinaca.", desc_en: "Cheese and spinach." },
      { id: "croq-chorizo", nombre: "Croquetas de Chorizo", precio: 180, desc: "Chorizo español, cremosas por dentro.", desc_en: "Spanish chorizo, creamy inside." },
      { id: "croq-pollo", nombre: "Croquetas de Pollo", precio: 180 },
      { id: "bastones-mozz", nombre: "Bastones de Mozzarella", precio: 180, desc_en: "Mozzarella sticks." },
      { id: "croq-mixtas", nombre: "Croquetas Mixtas", precio: 180, desc: "Pollo, chorizo, duende y bastones de mozzarella.", desc_en: "Chicken, chorizo, cheese-spinach croquettes and mozzarella sticks." },
      { id: "cat-pollo", nombre: "Catibías de Pollo", precio: 180, desc_en: "Cassava turnovers, chicken." },
      { id: "cat-queso", nombre: "Catibías de Queso", precio: 180, desc_en: "Cassava turnovers, cheese." },
      { id: "cat-chorizo", nombre: "Catibías de Chorizo", precio: 180, desc_en: "Cassava turnovers, chorizo." },
      { id: "cat-mixtas", nombre: "Catibías Mixtas", precio: 180, desc_en: "Assorted cassava turnovers." },
      { id: "flautas", nombre: "Flautas de Pollo", precio: 210, desc_en: "Crispy chicken flautas." },
      { id: "lomo-sal", nombre: "Lomo de Cerdo a la Sal", precio: 195, desc: "Horneado a la sal, macerado en aceite de oliva extra virgen.", desc_en: "Salt-baked pork loin, marinated in extra virgin olive oil." },
    ]},
    { id: "especial", cat: "Especial del día", cat_en: "Today's special", items: [
      { id: "paella", nombre: "Paella Marinera", precio: 550, desc: "Arroz con camarones, mejillones, almejas y calamar.", desc_en: "Rice with shrimp, mussels, clams and squid.", tag: "Destacado" },
    ]},
    { id: "grill", cat: "Al Grill", cat_en: "From the grill", items: [
      { id: "costillas", nombre: "Costillas a la Parrilla", precio: 590, desc: "La especialidad de la casa.", desc_en: "Grilled ribs, the house specialty.", tag: "Destacado" },
      { id: "pechugas", nombre: "Pechugas a la Plancha", precio: 390, desc_en: "Grilled chicken breast." },
      { id: "cordon-bleu", nombre: "Pechuga Cordon Bleu", precio: 590, desc_en: "Chicken cordon bleu." },
      { id: "chuletas", nombre: "Chuletas a la Parrilla", precio: 390, desc_en: "Grilled pork chops." },
      { id: "filete-cerdo", nombre: "Filete de Cerdo", precio: 500, desc_en: "Pork tenderloin." },
      { id: "salchichas", nombre: "Salchichas Alemanas", precio: 350, desc_en: "German sausages." },
      { id: "longaniza", nombre: "Longaniza Casera", precio: 390, desc_en: "Homemade Dominican sausage." },
      { id: "mero", nombre: "Mero a la Plancha", precio: 390, desc_en: "Grilled grouper." },
      { id: "salmon", nombre: "Salmón a la Plancha", precio: 650, desc_en: "Grilled salmon." },
      { id: "camarones-grill", nombre: "Camarones al Grill", precio: 500, desc_en: "Grilled shrimp." },
      { id: "gambas", nombre: "Gambas al Ajillo", precio: 750, desc_en: "Garlic prawns." },
      { id: "bandeja", nombre: "Bandeja Criolla", precio: 750, desc_en: "Traditional Creole platter." },
      { id: "parrillada-2", nombre: "Parrillada Mixta (2–3 personas)", precio: 1150, desc_en: "Mixed grill for 2–3." },
      { id: "parrillada-3", nombre: "Parrillada Mixta (3–4 personas)", precio: 1750, desc_en: "Mixed grill for 3–4." },
      { id: "parrillada-4", nombre: "Parrillada Mixta (4–5 personas)", precio: 2350, desc_en: "Mixed grill for 4–5." },
      { id: "parrillada-5", nombre: "Parrillada Mixta (5–6 personas)", precio: 2850, desc_en: "Mixed grill for 5–6." },
    ]},
    { id: "angus", cat: "Cortes Angus", cat_en: "Angus cuts", nota: "Importados", nota_en: "Imported", items: [
      { id: "churrasco", nombre: "Churrasco Angus 8 oz", precio: 1200, desc: "Churrasco a la parrilla.", desc_en: "Grilled skirt steak.", tag: "Destacado", opciones: "termino" },
      { id: "flap", nombre: "Flap Meat 8 oz", precio: 900, opciones: "termino" },
      { id: "picana", nombre: "Picaña Angus 16–18 oz", precio: 1100, desc_en: "Angus picanha.", opciones: "termino" },
      { id: "ribeye", nombre: "Rib Eye 14–16 oz", precio: 1450, opciones: "termino" },
    ]},
    { id: "hamburguesas", cat: "Hamburguesas", cat_en: "Burgers", items: [
      { id: "smash-oklahoma", nombre: "Smash con Cebolla (Oklahoma)", precio: 375, desc: "Doble carne 100 % res prensada con cebolla fina cocida en la plancha.", desc_en: "Double 100% beef smash patties with onions griddled in.", tag: "Más popular" },
      { id: "smash-clasica", nombre: "Smash Doble Clásica", precio: 350, desc: "Doble carne 100 % res al estilo smash: bordes crujientes, centro tierno.", desc_en: "Double 100% beef smash: crispy edges, tender center." },
      { id: "burger-angus", nombre: "Hamburguesa Angus", precio: 525, desc: "Angus jugosa con lechuga y tomate en pan brioche.", desc_en: "Juicy Angus with lettuce and tomato on brioche.", opciones: "termino" },
      { id: "pollo-crispy", nombre: "Pollo Crispy", precio: 390, desc: "Pechuga empanizada al estilo casero.", desc_en: "Homestyle breaded chicken breast." },
      { id: "burger-pollo", nombre: "Pechuga de Pollo", precio: 350, desc: "Con queso cheddar, lechuga y tomate.", desc_en: "With cheddar, lettuce and tomato." },
    ]},
    { id: "embutidos", cat: "Embutidos", cat_en: "Charcuterie", items: [
      { id: "serrano", nombre: "Tabla de Jamón Serrano", precio: 290, desc_en: "Serrano ham board." },
      { id: "tabla-embutidos", nombre: "Tabla de Embutidos", precio: 305, desc_en: "Cured meats board." },
      { id: "manchego", nombre: "Tabla de Queso Manchego", precio: 180, desc_en: "Manchego cheese board." },
      { id: "provoleta", nombre: "Provoleta", precio: 275, desc: "Provolone fundido sobre pomodoro con chispas de tocineta.", desc_en: "Melted provolone over pomodoro with bacon bits." },
    ]},
    { id: "mofongos", cat: "Mofongos", cat_en: "Mofongos", items: [
      { id: "mofongo", nombre: "Mofongo", precio: 390, desc_en: "Mashed fried plantain, Dominican style." },
      { id: "mofongo-mixto", nombre: "Mofongo Mixto", precio: 490 },
      { id: "mofongo-camarones", nombre: "Mofongo de Camarones", precio: 750, desc_en: "With shrimp." },
    ]},
    { id: "pastas", cat: "Pastas", cat_en: "Pasta", items: [
      { id: "pomodoro", nombre: "Pasta Pomodoro", precio: 250 },
      { id: "bechamel", nombre: "Pasta Bechamel", precio: 250 },
      { id: "pasta-pollo", nombre: "Pasta de Pollo", precio: 400, desc_en: "With chicken." },
      { id: "bolonesa", nombre: "Boloñesa", precio: 450, desc_en: "Bolognese." },
      { id: "pasta-camarones", nombre: "Pasta de Camarones", precio: 550, desc_en: "With shrimp." },
    ]},
    { id: "ensaladas", cat: "Ensaladas y Wraps", cat_en: "Salads & wraps", items: [
      { id: "ens-fresca", nombre: "Ensalada Fresca", precio: 140, desc_en: "Fresh salad." },
      { id: "ens-pollo", nombre: "Ensalada de Pollo", precio: 350, desc_en: "Chicken salad." },
      { id: "tortilla", nombre: "Tortilla Española", precio: 300, desc_en: "Spanish omelette." },
      { id: "wrap-veg", nombre: "Wrap de Vegetales", precio: 250, desc_en: "Veggie wrap." },
      { id: "wrap-pollo", nombre: "Wrap de Pollo", precio: 350, desc_en: "Chicken wrap." },
      { id: "wrap-angus", nombre: "Wrap Angus", precio: 350, desc_en: "Angus beef wrap." },
      { id: "wrap-camarones", nombre: "Wrap de Camarones", precio: 450, desc_en: "Shrimp wrap." },
    ]},
    { id: "caldos", cat: "Caldos y Cremas", cat_en: "Soups", items: [
      { id: "caldo-montanez", nombre: "Caldo Montañez", precio: 350, desc: "Cerdo, pollo, salchichas y alubias. Para el frío de Constanza.", desc_en: "Pork, chicken, sausage and beans. Made for Constanza's cold nights.", tag: "Destacado" },
      { id: "crema-auyama", nombre: "Crema de Auyama", precio: 220, desc_en: "Creamy pumpkin soup." },
    ]},
    { id: "guarniciones", cat: "Guarniciones", cat_en: "Sides", items: [
      { id: "casabe", nombre: "Casabe", precio: 70, desc_en: "Cassava flatbread." },
      { id: "papas-wedge", nombre: "Papas Wedge", precio: 75, desc_en: "Potato wedges." },
      { id: "yuca", nombre: "Bastones de Yuca", precio: 75, desc_en: "Cassava fries." },
      { id: "pure-papas", nombre: "Puré de Papas", precio: 90, desc_en: "Mashed potatoes." },
      { id: "papas-salteadas", nombre: "Papas Salteadas", precio: 110, desc_en: "Sautéed potatoes." },
      { id: "pure-rabanos", nombre: "Puré de Rábanos", precio: 120, desc_en: "Radish purée." },
      { id: "veg-grill", nombre: "Vegetales al Grill", precio: 120, desc_en: "Grilled vegetables." },
      { id: "papas-fritas", nombre: "Papas Fritas", precio: null, desc_en: "French fries." },
      { id: "tostones", nombre: "Tostones", precio: null, desc_en: "Fried green plantains." },
      { id: "pan", nombre: "Pan Fresco", precio: null, desc_en: "Fresh bread." },
    ]},
    { id: "postres", cat: "Postres", cat_en: "Desserts", items: [
      { id: "brownies", nombre: "Brownies", precio: 105 },
      { id: "cortado", nombre: "Cortado de Leche", precio: 160, desc_en: "Dominican milk fudge." },
      { id: "tarta-vasca", nombre: "Tarta de Queso Vasca", precio: 195, desc_en: "Basque cheesecake." },
      { id: "tarta-oreo", nombre: "Tarta de Queso y Oreo", precio: 240, desc: "Tarta de queso vasca con trozos de Oreo.", desc_en: "Basque cheesecake with Oreo chunks." },
    ]},
  ],

  // Platos que aparecen en "Lo que más se pide".
  destacados: ["churrasco", "costillas", "smash-oklahoma", "caldo-montanez"],
};

/* Fotos (hoy alojadas en Wix: pasarlas a /assets/fotos antes de cerrar Wix). */
const FOTO = (id, ext, w, h) =>
  `https://static.wixstatic.com/media/15a47a_${id}~mv2.${ext}/v1/fill/w_${w},h_${h},al_c,q_80/foto.jpg`;
const FOTO_GRANDE = (id, ext) =>
  `https://static.wixstatic.com/media/15a47a_${id}~mv2.${ext}/v1/fit/w_1800,h_1400,q_85/foto.jpg`;

const GALERIA = [
  { id: "a88d45bad9604b8e86485504f5ceb1d0", ext: "jpeg", evento: "Noches especiales", evento_en: "Special nights" },
  { id: "14774a964754474ba0e8d1a5fbd65554", ext: "jpg",  evento: "Música en vivo", evento_en: "Live music" },
  { id: "c404c074797f48baa39b01f504b448f8", ext: "jpeg", evento: "San Valentín", evento_en: "Valentine's" },
  { id: "8b2e9ec488734916b5369d37447dd426", ext: "jpeg", evento: "Aniversario", evento_en: "Anniversary" },
  { id: "92621c5477b84560ac97d41d13e0477b", ext: "jpeg", evento: "Noches especiales", evento_en: "Special nights" },
  { id: "d9f676e735694f4ebca5e6cf993f2994", ext: "jpg",  evento: "Música en vivo", evento_en: "Live music" },
  { id: "b0cafc72de344552818d7a20114bfd97", ext: "jpeg", evento: "San Valentín", evento_en: "Valentine's" },
  { id: "9ee69fe089d74f639c890eb1200b67eb", ext: "jpeg", evento: "Aniversario", evento_en: "Anniversary" },
  { id: "791414186eeb4e06aa6ae98cb8ac2ce3", ext: "jpeg", evento: "Noches especiales", evento_en: "Special nights" },
  { id: "69ce27cac3b742fb8e855d3d17dc8e71", ext: "jpeg", evento: "San Valentín", evento_en: "Valentine's" },
  { id: "f716c1daca7d4ad8a819b81b3efab3e8", ext: "jpeg", evento: "Aniversario", evento_en: "Anniversary" },
  { id: "49aecab614d34d8f9a7b7f13e260f395", ext: "jpeg", evento: "Noches especiales", evento_en: "Special nights" },
  { id: "7544ec23be8d43beb3b6f7951fe6cd55", ext: "jpeg", evento: "Noches especiales", evento_en: "Special nights" },
  { id: "371d5ad616164c75a08e9ca15640119b", ext: "jpeg", evento: "Noches especiales", evento_en: "Special nights" },
];
