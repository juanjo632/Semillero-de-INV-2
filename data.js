// Datos iniciales realistas para restaurantes en Medellín (COP)
// Incluye el ejemplo exacto del boceto (Bandeja Paisa) más platos típicos locales.

window.DEFAULT_DATA = {
  restaurantName: "Sazón Paisa — Laureles, Medellín",
  desiredMarginPct: 25,
  includeFixedCosts: true,
  monthlyPlatesEstimate: 1500,

  fixedCosts: [
    { id: "fc-arriendo", name: "Arriendo local (Laureles)", category: "Infraestructura", amount: 5200000 },
    { id: "fc-nomina", name: "Nómina y prestaciones (4 personas)", category: "Personal", amount: 6400000 },
    { id: "fc-servicios", name: "Servicios públicos (EPM: energía, gas, agua)", category: "Servicios", amount: 1450000 },
    { id: "fc-otros", name: "Internet, POS, aseo y contabilidad", category: "Operación", amount: 450000 }
  ],

  channels: [
    {
      id: "salon",
      name: "En Salón (Físico)",
      shortName: "Salón",
      type: "physical",
      baseCommissionPct: 0,
      ivaOnCommissionPct: 0,
      paymentGatewayPct: 0.8, // promedio datáfono / Nequi
      adsAndPromoPct: 0,
      fixedOrderFee: 0,
      usesPackaging: false,
      color: "#16A34A",
      notes: "Sin comisión de intermediarios ni empaque desechable. Costo promedio de datáfono/QR."
    },
    {
      id: "rappi",
      name: "Rappi",
      shortName: "Rappi",
      type: "app",
      baseCommissionPct: 28,
      ivaOnCommissionPct: 19, // 19% de IVA sobre la comisión -> 28% * 1.19 = 33.32%
      paymentGatewayPct: 0,
      adsAndPromoPct: 0,
      fixedOrderFee: 0,
      usesPackaging: true,
      color: "#FF441F",
      notes: "Comisión estándar marketplace (28%) + IVA 19% sobre comisión (33.32% total). Puedes activar pauta o promos en Canales."
    },
    {
      id: "didi",
      name: "DiDi Food",
      shortName: "DiDi Food",
      type: "app",
      baseCommissionPct: 25,
      ivaOnCommissionPct: 19, // 25% * 1.19 = 29.75%
      paymentGatewayPct: 0,
      adsAndPromoPct: 0,
      fixedOrderFee: 0,
      usesPackaging: true,
      color: "#FF7A00",
      notes: "Comisión referencia (25%) + IVA 19% sobre comisión (29.75% total)."
    },
    {
      id: "propio",
      name: "Domicilio Propio (WhatsApp)",
      shortName: "WhatsApp",
      type: "own_delivery",
      baseCommissionPct: 0,
      ivaOnCommissionPct: 0,
      paymentGatewayPct: 0.5,
      adsAndPromoPct: 0,
      fixedOrderFee: 1500, // aporte subsidio mensajero no cubierto por el cliente
      usesPackaging: true,
      color: "#0284C7",
      notes: "Canal directo sin comisiones de app; solo empaque y diferencia de envío."
    }
  ],

  ingredients: [
    { id: "ing-frijol", name: "Frijol cargamanto cocido (porción)", unit: "porción 200g", cost: 1650, supplier: "Plaza Minorista - Granos El Paisa", updatedAt: "2026-12-01" },
    { id: "ing-arroz", name: "Arroz blanco cocido", unit: "porción 180g", cost: 750, supplier: "Plaza Minorista - Granos El Paisa", updatedAt: "2026-12-01" },
    { id: "ing-chicharron", name: "Tocino carnudo / Chicharrón", unit: "porción 150g", cost: 3400, supplier: "Carnes Antioquia S.A.", updatedAt: "2026-12-03" },
    { id: "ing-carne-molida", name: "Carne molida de res magra", unit: "porción 120g", cost: 2450, supplier: "Carnes Antioquia S.A.", updatedAt: "2026-12-03" },
    { id: "ing-chorizo", name: "Chorizo antioqueño artesanal", unit: "unidad", cost: 1100, supplier: "Embutidos Envigado", updatedAt: "2026-11-28" },
    { id: "ing-huevo", name: "Huevo AA + Arepa + Tajada + Aguacate", unit: "combo guarnición", cost: 1290, supplier: "Fruver La 70", updatedAt: "2026-12-02" },
    { id: "ing-pechuga", name: "Pechuga de pollo fresca", unit: "porción 220g", cost: 3600, supplier: "Avícola del Valle", updatedAt: "2026-12-02" },
    { id: "ing-papa-criolla", name: "Papas (criolla, pastusa y sabanera) + Guasca", unit: "mix 300g", cost: 2100, supplier: "Fruver La 70", updatedAt: "2026-12-02" },
    { id: "ing-crema-alcap", name: "Crema de leche + Alcaparras + Aguacate", unit: "set guarnición", cost: 1450, supplier: "Makro Medellín", updatedAt: "2026-11-30" },
    { id: "ing-pan-brioche", name: "Pan brioche artesanal", unit: "unidad", cost: 1800, supplier: "Panadería Artesanal Poblado", updatedAt: "2026-12-01" },
    { id: "ing-carne-burger", name: "Carne Angus artesanal 150g + Queso", unit: "porción", cost: 5100, supplier: "Carnes Antioquia S.A.", updatedAt: "2026-12-03" },
    { id: "ing-vegetales-burger", name: "Vegetales, tocineta y salsas de la casa", unit: "porción", cost: 1950, supplier: "Fruver La 70", updatedAt: "2026-12-02" },
    { id: "ing-papa-francesa", name: "Papa a la francesa congelada", unit: "porción 150g", cost: 1650, supplier: "Makro Medellín", updatedAt: "2026-11-30" },
    { id: "ing-limon-panela", name: "Limón tahití + Panela + Hielo", unit: "vaso 14oz", cost: 850, supplier: "Fruver La 70", updatedAt: "2026-12-02" },
    { id: "ing-coca", name: "Gaseosa personal 400ml", unit: "botella", cost: 1950, supplier: "Distribuidora Central", updatedAt: "2026-12-01" }
  ],

  dishes: [
    {
      id: "dish-bandeja",
      name: "Bandeja Paisa Tradicional",
      category: "Platos Fuertes",
      packagingCost: 1800,
      monthlyUnits: 420,
      competitorAvgSalon: 29500,
      competitorAvgApp: 34900,
      prices: {
        salon: 28000,
        rappi: 30000,
        didi: 30000,
        propio: 29000
      },
      recipe: [
        { ingredientId: "ing-frijol", qty: 1 },
        { ingredientId: "ing-arroz", qty: 1 },
        { ingredientId: "ing-chicharron", qty: 1 },
        { ingredientId: "ing-carne-molida", qty: 1 },
        { ingredientId: "ing-chorizo", qty: 1 },
        { ingredientId: "ing-huevo", qty: 1 }
      ]
    },
    {
      id: "dish-burger",
      name: "Hamburguesa Artesanal Doble",
      category: "Rápidas",
      packagingCost: 2200,
      monthlyUnits: 380,
      competitorAvgSalon: 26000,
      competitorAvgApp: 31500,
      prices: {
        salon: 25000,
        rappi: 28000,
        didi: 27500,
        propio: 26500
      },
      recipe: [
        { ingredientId: "ing-pan-brioche", qty: 1 },
        { ingredientId: "ing-carne-burger", qty: 1 },
        { ingredientId: "ing-vegetales-burger", qty: 1 },
        { ingredientId: "ing-papa-francesa", qty: 1 }
      ]
    },
    {
      id: "dish-ajiaco",
      name: "Ajiaco Santafereño Especial",
      category: "Sopas y Típicos",
      packagingCost: 2100,
      monthlyUnits: 290,
      competitorAvgSalon: 25000,
      competitorAvgApp: 29900,
      prices: {
        salon: 24500,
        rappi: 29900,
        didi: 28900,
        propio: 26000
      },
      recipe: [
        { ingredientId: "ing-pechuga", qty: 1 },
        { ingredientId: "ing-papa-criolla", qty: 1 },
        { ingredientId: "ing-arroz", qty: 1 },
        { ingredientId: "ing-crema-alcap", qty: 1 }
      ]
    },
    {
      id: "dish-limonada",
      name: "Limonada de Panela 14oz",
      category: "Bebidas",
      packagingCost: 650,
      monthlyUnits: 410,
      competitorAvgSalon: 6500,
      competitorAvgApp: 8500,
      prices: {
        salon: 6000,
        rappi: 8500,
        didi: 8000,
        propio: 6500
      },
      recipe: [
        { ingredientId: "ing-limon-panela", qty: 1 }
      ]
    }
  ],

  combos: [
    {
      id: "combo-paisa",
      name: "Combo Paisa para 2 + Bebidas",
      description: "2 Bandejas Paisas + 2 Limonadas de Panela. Diluye el empaque y sube el ticket promedio en Apps.",
      dishIds: ["dish-bandeja", "dish-bandeja", "dish-limonada", "dish-limonada"],
      sharedPackagingCost: 3400, // empaque grupal optimizado
      appPrice: 78000,
      salonPrice: 64000,
      channelId: "rappi"
    },
    {
      id: "combo-burger",
      name: "Combo Burger + Limonada",
      description: "Hamburguesa Artesanal + Limonada de Panela. La bebida tiene bajo costo y compensa la comisión de la App.",
      dishIds: ["dish-burger", "dish-limonada"],
      sharedPackagingCost: 2500,
      appPrice: 39500,
      salonPrice: 29500,
      channelId: "rappi"
    }
  ],

  competitors: [
    { id: "comp-1", name: "Típicos La 33", zone: "Laureles", dishName: "Bandeja Paisa Tradicional", salonPrice: 29000, rappiPrice: 35900, didiPrice: 33900 },
    { id: "comp-2", name: "Fogón Antioqueño", zone: "El Poblado", dishName: "Bandeja Paisa Tradicional", salonPrice: 34000, rappiPrice: 42500, didiPrice: 39900 },
    { id: "comp-3", name: "Burger Barrio", zone: "Envigado", dishName: "Hamburguesa Artesanal Doble", salonPrice: 26500, rappiPrice: 32900, didiPrice: 31500 },
    { id: "comp-4", name: "Olla & Sabor", zone: "Belén", dishName: "Ajiaco Santafereño Especial", salonPrice: 24000, rappiPrice: 29500, didiPrice: 28500 }
  ],

  // Facturas simuladas para el módulo de escaneo IA (ícono superior derecho del boceto)
  sampleInvoices: [
    {
      id: "inv-carnes",
      title: "Factura #FE-4821 — Carnes Antioquia S.A. (Alza por temporada)",
      date: "2026-12-07",
      supplier: "Carnes Antioquia S.A.",
      items: [
        { ingredientId: "ing-chicharron", name: "Tocino carnudo / Chicharrón", oldCost: 3400, newCost: 4200 },
        { ingredientId: "ing-carne-molida", name: "Carne molida de res magra", oldCost: 2450, newCost: 2950 },
        { ingredientId: "ing-carne-burger", name: "Carne Angus artesanal 150g + Queso", oldCost: 5100, newCost: 5800 }
      ]
    },
    {
      id: "inv-fruver",
      title: "Factura #PM-1094 — Plaza Minorista & Fruver La 70 (Estabilización)",
      date: "2026-12-07",
      supplier: "Fruver La 70",
      items: [
        { ingredientId: "ing-papa-criolla", name: "Papas + Guasca", oldCost: 2100, newCost: 1850 },
        { ingredientId: "ing-huevo", name: "Huevo AA + Arepa + Tajada + Aguacate", oldCost: 1290, newCost: 1650 },
        { ingredientId: "ing-limon-panela", name: "Limón tahití + Panela + Hielo", oldCost: 850, newCost: 780 }
      ]
    }
  ],

  platformConnections: {
    rappi: {
      channelId: "rappi",
      name: "Rappi",
      connected: true,
      storeCode: "RP-MDE-4091",
      lastSync: "Hace 1 min",
      modeLabel: "Webhook Partner API (Enlace en vivo)"
    },
    didi: {
      channelId: "didi",
      name: "DiDi Food",
      connected: true,
      storeCode: "DD-MDE-8832",
      lastSync: "Hace 2 min",
      modeLabel: "Conector DiDi Open API (Enlace en vivo)"
    }
  },

  appOrders: [
    {
      id: "RP-9485",
      channelId: "rappi",
      bucket: "actual",
      statusLabel: "En preparación",
      customerAlias: "Camila R.",
      timestamp: "Hoy, 10:44 a. m.",
      items: [
        { dishId: "dish-ajiaco", qty: 1 },
        { dishId: "dish-limonada", qty: 1 }
      ]
    },
    {
      id: "DD-3105",
      channelId: "didi",
      bucket: "actual",
      statusLabel: "En camino",
      customerAlias: "Mateo G.",
      timestamp: "Hoy, 10:38 a. m.",
      items: [
        { dishId: "dish-bandeja", qty: 1 }
      ]
    },
    {
      id: "RP-9482",
      channelId: "rappi",
      bucket: "actual",
      statusLabel: "Esperando repartidor",
      customerAlias: "Valentina M.",
      timestamp: "Hoy, 10:29 a. m.",
      items: [
        { dishId: "dish-burger", qty: 2 },
        { dishId: "dish-limonada", qty: 2 }
      ]
    },
    {
      id: "DD-3098",
      channelId: "didi",
      bucket: "reciente",
      statusLabel: "Entregado",
      customerAlias: "Sebastián T.",
      timestamp: "Hoy, 9:45 a. m.",
      items: [
        { dishId: "dish-bandeja", qty: 2 },
        { dishId: "dish-limonada", qty: 2 }
      ]
    },
    {
      id: "RP-9460",
      channelId: "rappi",
      bucket: "reciente",
      statusLabel: "Entregado",
      customerAlias: "Laura P.",
      timestamp: "Ayer, 7:55 p. m.",
      items: [
        { dishId: "dish-burger", qty: 1 }
      ]
    },
    {
      id: "RP-9441",
      channelId: "rappi",
      bucket: "reciente",
      statusLabel: "Entregado",
      customerAlias: "Andrés V.",
      timestamp: "Ayer, 1:20 p. m.",
      items: [
        { dishId: "dish-ajiaco", qty: 2 }
      ]
    },
    {
      id: "DD-3074",
      channelId: "didi",
      bucket: "reciente",
      statusLabel: "Entregado",
      customerAlias: "Juliana C.",
      timestamp: "Hace 2 días, 12:15 p. m.",
      items: [
        { dishId: "dish-bandeja", qty: 1 },
        { dishId: "dish-limonada", qty: 1 }
      ]
    },
    {
      id: "RP-8910",
      channelId: "rappi",
      bucket: "antiguo",
      statusLabel: "Entregado",
      customerAlias: "Daniel O.",
      timestamp: "28 Nov 2026, 1:10 p. m.",
      items: [
        { dishId: "dish-bandeja", qty: 3 }
      ]
    },
    {
      id: "DD-2754",
      channelId: "didi",
      bucket: "antiguo",
      statusLabel: "Entregado",
      customerAlias: "Manuela S.",
      timestamp: "24 Nov 2026, 8:05 p. m.",
      items: [
        { dishId: "dish-burger", qty: 2 },
        { dishId: "dish-limonada", qty: 2 }
      ]
    },
    {
      id: "RP-8622",
      channelId: "rappi",
      bucket: "antiguo",
      statusLabel: "Entregado",
      customerAlias: "Felipe H.",
      timestamp: "18 Nov 2026, 12:50 p. m.",
      items: [
        { dishId: "dish-bandeja", qty: 1 }
      ]
    }
  ],

  siigoConfig: {
    companyName: "Sazón Paisa S.A.S.",
    companyNit: "901.482.310-4",
    accountEmail: "contabilidad@sazonpaisa.co",
    environment: "Siigo Nube • Facturación & Contabilidad",
    einvoice: {
      connected: true,
      resolution: "DIAN Res. 18764059128340",
      prefix: "FE",
      nextNumber: 1482,
      autoEmitApps: true,
      lastSync: "Hace 2 min",
      sentToday: 18
    },
    notesExpenses: {
      connected: true,
      costCenter: "Sede Laureles — Cocina y Apps",
      autoSyncPurchases: true,
      autoCreditNotes: true,
      lastSync: "Hace 4 min",
      uploadedThisMonth: 24
    },
    documents: [
      {
        id: "FE-1481",
        docType: "factura",
        typeLabel: "Factura Electrónica",
        party: "Consumidor Final (Rappi #RP-9482)",
        nit: "222222222222",
        concept: "2x Hamburguesa Artesanal + 2x Limonada",
        amount: 73000,
        status: "Aceptada DIAN",
        timestamp: "Hoy, 10:31 a. m."
      },
      {
        id: "FE-1480",
        docType: "factura",
        typeLabel: "Factura Electrónica",
        party: "Consumidor Final (DiDi #DD-3098)",
        nit: "222222222222",
        concept: "2x Bandeja Paisa + 2x Limonada",
        amount: 76000,
        status: "Aceptada DIAN",
        timestamp: "Hoy, 9:46 a. m."
      },
      {
        id: "NC-204",
        docType: "nota_credito",
        typeLabel: "Nota Crédito",
        party: "Rappi S.A.S. (Ajuste #RP-9439)",
        nit: "900.843.898-9",
        concept: "Anulación parcial ítem faltante",
        amount: 8500,
        status: "Sincronizada Siigo",
        timestamp: "Ayer, 8:15 p. m."
      },
      {
        id: "ND-089",
        docType: "nota_debito",
        typeLabel: "Nota Débito",
        party: "Carnes Antioquia S.A.",
        nit: "811.024.519-2",
        concept: "Ajuste diferencia peso lote #FE-4821",
        amount: 48000,
        status: "Sincronizada Siigo",
        timestamp: "Ayer, 4:10 p. m."
      },
      {
        id: "DS-512",
        docType: "gasto",
        typeLabel: "Gasto / Compra",
        party: "Plaza Minorista - Granos El Paisa",
        nit: "890.903.412-1",
        concept: "Compra insumos semanales (fríjol y arroz)",
        amount: 640000,
        status: "Contabilizado Siigo",
        timestamp: "Hace 2 días, 10:05 a. m."
      },
      {
        id: "DS-511",
        docType: "gasto",
        typeLabel: "Gasto / Compra",
        party: "Empresas Públicas de Medellín (EPM)",
        nit: "890.904.996-1",
        concept: "Factura servicios públicos mensuales",
        amount: 1450000,
        status: "Contabilizado Siigo",
        timestamp: "Hace 3 días, 3:20 p. m."
      }
    ]
  }
};
