(() => {
  const STORAGE_KEY = "semaforo_gastro_medellin_v1";
  const E = window.FinanceEngine;

  let state = loadState();
  let currentView = "semaforo";
  let selectedDishId = state.dishes[0]?.id || "";
  let selectedAppChannelId = "rappi";
  let selectedManageDishId = state.dishes[0]?.id || "";
  let volumeSimOrders = 200;
  let selectedOrderBucket = "actual";
  let selectedOrderPlatform = "all";
  let selectedOrderId = state.appOrders?.[0]?.id || "";
  let selectedSiigoFilter = "all";

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.dishes) && Array.isArray(parsed.channels)) {
          const defaults = deepClone(window.DEFAULT_DATA);
          if (!parsed.platformConnections) parsed.platformConnections = defaults.platformConnections;
          if (!Array.isArray(parsed.appOrders)) parsed.appOrders = defaults.appOrders;
          if (!parsed.siigoConfig) parsed.siigoConfig = defaults.siigoConfig;
          return parsed;
        }
      }
    } catch (_) {
      // ignore corrupted storage
    }
    return deepClone(window.DEFAULT_DATA);
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // ignore storage quota errors
    }
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.add("hidden"), 3000);
  }

  function updateGlobalChrome() {
    const fixedPerDish = E.getFixedCostPerDish(state);
    const totalFixed = E.getTotalMonthlyFixedCosts(state);
    document.getElementById("sidebar-fixed-per-dish").textContent = `${E.formatCOP(fixedPerDish)} / plato`;
    document.getElementById("sidebar-fixed-hint").textContent =
      `${E.formatCOP(totalFixed)} mes ÷ ${state.monthlyPlatesEstimate} platos`;

    const marginInput = document.getElementById("input-desired-margin");
    if (document.activeElement !== marginInput) {
      marginInput.value = state.desiredMarginPct;
    }
    document.getElementById("toggle-fixed-costs").checked = Boolean(state.includeFixedCosts);

    const viewMeta = {
      semaforo: ["Semáforo de Rentabilidad", "Compara Salón vs. Apps y descubre si realmente ganas o pierdes dinero en cada pedido."],
      platos: ["Platos e Ingredientes (Escandallo)", "Calcula el costo exacto de tus recetas y empaques por cada producto."],
      gastos: ["Gastos Fijos del Restaurante", "Arriendo, nómina y servicios públicos prorrateados para conocer tu costo real."],
      canales: ["Canales, Comisiones y Costos Ocultos", "Configura comisiones, IVA (19%), datáfono, pauta y promociones."],
      compras: ["Compras, Precios y Proveedores", "Actualiza el precio de un insumo aquí y se recalcula toda la carta automáticamente."],
      combos: ["Estrategia de Combos Rentables", "Agrupa platos y bebidas de bajo costo para diluir empaque y comisión en Apps."],
      competencia: ["Reseña de Precios y Competidores", "Compara tus precios en Salón y Apps frente a restaurantes similares en Medellín."],
      integraciones: ["Pedidos en Vivo — Rappi y DiDi Food", "Enlace visual con tus apps de domicilio y rentabilidad neta real ($ COP y %) por cada pedido."],
      siigo: ["Conexión Contable — Siigo Nube", "Simulación de enlace con Siigo para facturación electrónica DIAN y carga de notas débito, crédito y gastos."]
    };

    const [title, sub] = viewMeta[currentView] || viewMeta.semaforo;
    document.getElementById("view-title").textContent = title;
    document.getElementById("view-subtitle").textContent = sub;
  }

  function render() {
    updateGlobalChrome();
    const container = document.getElementById("main-content");

    if (currentView === "semaforo") renderSemaforoView(container);
    else if (currentView === "platos") renderPlatosView(container);
    else if (currentView === "gastos") renderGastosView(container);
    else if (currentView === "canales") renderCanalesView(container);
    else if (currentView === "compras") renderComprasView(container);
    else if (currentView === "combos") renderCombosView(container);
    else if (currentView === "competencia") renderCompetenciaView(container);
    else if (currentView === "integraciones") renderIntegracionesView(container);
    else if (currentView === "siigo") renderSiigoView(container);
  }

  /* =========================================================
     1. SEMÁFORO DE RENTABILIDAD (Vista Principal del Boceto)
     ========================================================= */
  function renderSemaforoView(container) {
    const dish = state.dishes.find((d) => d.id === selectedDishId) || state.dishes[0];
    if (!dish) {
      container.innerHTML = `<div class="card"><p>No hay platos registrados. Ve a <strong>Platos e Ingredientes</strong> para agregar uno.</p></div>`;
      return;
    }
    selectedDishId = dish.id;

    const salonChannel = state.channels.find((c) => c.id === "salon") || state.channels[0];
    const appChannels = state.channels.filter((c) => c.id !== "salon");
    const appChannel = appChannels.find((c) => c.id === selectedAppChannelId) || appChannels[0] || salonChannel;
    selectedAppChannelId = appChannel.id;

    const salonRes = E.analyzeDishOnChannel(dish, salonChannel, state);
    const appRes = E.analyzeDishOnChannel(dish, appChannel, state);

    const sem = appRes.semaphore;
    const monthlyVolumeImpact = appRes.activeProfit * volumeSimOrders;
    const salonMonthlyImpact = salonRes.activeProfit * volumeSimOrders;

    container.innerHTML = `
      <!-- Selector de plato y canal -->
      <div class="dish-toolbar">
        <div class="dish-selector-group">
          <label for="sel-dish"><strong>Plato a analizar:</strong></label>
          <select id="sel-dish" class="select-lg">
            ${state.dishes.map((d) => `<option value="${esc(d.id)}" ${d.id === dish.id ? "selected" : ""}>${esc(d.name)}</option>`).join("")}
          </select>

          <label for="sel-app-channel"><strong>Canal de envío / App:</strong></label>
          <select id="sel-app-channel" class="select-lg">
            ${appChannels.map((c) => `<option value="${esc(c.id)}" ${c.id === appChannel.id ? "selected" : ""}>${esc(c.name)} (${E.formatPct(E.getChannelEffectiveRates(c).totalPct, 2)})</option>`).join("")}
          </select>
        </div>
        <div class="card-sub">
          Meta configurada: <strong>${state.desiredMarginPct}%</strong> de margen ${state.includeFixedCosts ? "neto (con gastos fijos)" : "bruto (sin gastos fijos)"}
        </div>
      </div>

      <!-- 4 Cajas KPI (fiel al boceto: Ingredientes, Costo Empaque, Precio APP, Comisión + IVA) -->
      <div class="grid-4">
        <div class="kpi-box">
          <span class="kpi-label">Ingredientes</span>
          <span class="kpi-value tabular">${E.formatCOP(appRes.ingredientCost)}</span>
          <span class="kpi-foot">${dish.recipe.length} insumos en receta • <a href="#" id="link-edit-recipe">Editar receta</a></span>
        </div>

        <div class="kpi-box">
          <span class="kpi-label">Costo Empaque</span>
          <div class="kpi-input-inline">
            <input type="number" id="inp-dish-packaging" value="${dish.packagingCost}" min="0" step="100" />
          </div>
          <span class="kpi-foot">Caja, bolsa y cubiertos para envío</span>
        </div>

        <div class="kpi-box">
          <span class="kpi-label">Precio en ${esc(appChannel.shortName)}</span>
          <div class="kpi-input-inline">
            <input type="number" id="inp-dish-app-price" value="${appRes.price}" min="0" step="500" />
          </div>
          <span class="kpi-foot">En Salón está a ${E.formatCOP(salonRes.price)}</span>
        </div>

        <div class="kpi-box">
          <span class="kpi-label">Comisión ${esc(appChannel.shortName)} + IVA</span>
          <span class="kpi-value tabular" style="color:#b91c1c">${E.formatCOP(appRes.totalChannelFee)}</span>
          <span class="kpi-foot">Equivale al <strong>${E.formatPct(appRes.rates.totalPct, 2)}</strong> del precio</span>
        </div>
      </div>

      <!-- Comparativa lado a lado: En Salón vs En App (idéntico al boceto) -->
      <div class="grid-2">
        ${renderComparisonCard(salonRes, "highlight-salon", "🏪 En Salón (Físico)", true)}
        ${renderComparisonCard(appRes, "highlight-app", `🛵 En ${appChannel.name}`, false)}
      </div>

      <!-- Panel Semáforo y Decisión -->
      <section class="semaphore-panel status-${sem.status}">
        <div class="semaphore-top">
          <div class="traffic-light" aria-label="Semáforo financiero">
            <span class="bulb red ${sem.status === "red" ? "lit" : ""}"></span>
            <span class="bulb yellow ${sem.status === "yellow" ? "lit" : ""}"></span>
            <span class="bulb green ${sem.status === "green" ? "lit" : ""}"></span>
          </div>

          <div class="semaphore-info">
            <span class="sem-badge ${sem.badgeClass}">${sem.label}</span>
            <h3>Decisión para ${esc(dish.name)} en ${esc(appChannel.shortName)}: ${esc(sem.action)}</h3>
            <p>${esc(sem.summary)}</p>
          </div>
        </div>

        <div class="reco-box">
          <div>
            <div style="font-size:0.82rem;color:var(--text-muted)">Precio de equilibrio (ganancia $0): <strong>${appRes.breakEvenPrice ? E.formatCOP(appRes.breakEvenPrice) : "N/A"}</strong></div>
            <div style="font-size:0.95rem;margin-top:2px;">
              Precio recomendado para ganar <strong>${state.desiredMarginPct}%</strong>:
              <strong style="font-size:1.1rem;color:var(--accent)">${appRes.recommendedPrice ? E.formatCOP(appRes.recommendedPrice) : "Invíable con esta comisión"}</strong>
              ${dish.competitorAvgApp ? `<span style="font-size:0.8rem;color:var(--text-soft)">(Promedio competencia en Apps: ${E.formatCOP(dish.competitorAvgApp)})</span>` : ""}
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${appRes.recommendedPrice && appRes.recommendedPrice !== appRes.price ? `<button class="btn-primary" id="btn-apply-reco-price" data-price="${appRes.recommendedPrice}">Aplicar precio ${E.formatCOP(appRes.recommendedPrice)}</button>` : ""}
            <button class="btn-secondary" id="btn-go-combos">🥤 Simular en Combo</button>
          </div>
        </div>

        <div class="decision-rules">
          <div class="rule-box ${sem.status === "green" ? "active-rule" : ""}" style="border-color:${sem.status === "green" ? "var(--green)" : "var(--border)"}">
            <strong style="color:var(--green)">🟢 Verde — Quedarse en la App</strong>
            Tu margen real es igual o superior al ${state.desiredMarginPct}% deseado.
          </div>
          <div class="rule-box ${sem.status === "yellow" ? "active-rule" : ""}" style="border-color:${sem.status === "yellow" ? "var(--yellow)" : "var(--border)"}">
            <strong style="color:var(--yellow)">🟡 Amarillo — Ajustar precio o Combo</strong>
            Ganas poco (entre 5% y ${state.desiredMarginPct}%). Sube el precio o véndelo en combo con bebida.
          </div>
          <div class="rule-box ${sem.status === "red" ? "active-rule" : ""}" style="border-color:${sem.status === "red" ? "var(--red)" : "var(--border)"}">
            <strong style="color:var(--red)">🔴 Rojo — Salir de la App / Reestructurar</strong>
            Margen negativo o menor al 5%. Vender mucho te está consumiendo la caja.
          </div>
        </div>
      </section>

      <!-- La Trampa del Volumen (Tesis del proyecto) -->
      <section class="card volume-sim">
        <div class="card-header" style="margin-bottom:4px;">
          <div>
            <h3 class="card-title">⚠️ Simulador "La Trampa del Volumen"</h3>
            <p class="card-sub">¿Qué pasa si vendes muchos pedidos al mes por ${esc(appChannel.shortName)} sin revisar tu utilidad real?</p>
          </div>
          <span id="vol-badge" class="sem-badge ${monthlyVolumeImpact >= 0 ? "sem-green" : "sem-red"}">
            Impacto mensual: ${E.formatCOP(monthlyVolumeImpact)}
          </span>
        </div>

        <div class="slider-row">
          <label for="slider-volume"><strong>Pedidos mensuales de este plato:</strong> <span id="lbl-volume">${volumeSimOrders}</span> uds</label>
          <input type="range" id="slider-volume" min="20" max="600" step="10" value="${volumeSimOrders}" />
        </div>

        <div class="grid-3">
          <div class="rule-box">
            <span class="card-sub">Facturación bruta en ${esc(appChannel.shortName)}</span>
            <div id="vol-gross" style="font-size:1.15rem;font-weight:800;" class="tabular">${E.formatCOP(appRes.price * volumeSimOrders)}</div>
            <span class="card-sub">Parece mucha venta, pero...</span>
          </div>
          <div class="rule-box">
            <span class="card-sub">Se lleva la App (Comisión + IVA + Ocultos)</span>
            <div id="vol-fee" style="font-size:1.15rem;font-weight:800;color:#b91c1c;" class="tabular">-${E.formatCOP(appRes.totalChannelFee * volumeSimOrders)}</div>
            <span class="card-sub">Dinero que nunca entra a tu banco</span>
          </div>
          <div class="rule-box">
            <span class="card-sub">${state.includeFixedCosts ? "Utilidad neta real" : "Margen bruto"} vs. Salón</span>
            <div id="vol-net" style="font-size:1.15rem;font-weight:800;color:${monthlyVolumeImpact >= 0 ? "var(--green)" : "var(--red)"};" class="tabular">${E.formatCOP(monthlyVolumeImpact)}</div>
            <span class="card-sub">Esos mismos <span id="vol-units-copy">${volumeSimOrders}</span> platos en Salón dejarían <strong id="vol-salon">${E.formatCOP(salonMonthlyImpact)}</strong></span>
          </div>
        </div>
      </section>

      <!-- Vista panorámica de toda la carta -->
      <section class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">📋 Semáforo general de tu menú</h3>
            <p class="card-sub">Diagnóstico rápido de todos tus platos en Salón vs. ${esc(appChannel.shortName)}</p>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Plato</th>
                <th>Costo Receta</th>
                <th>Salón (Precio / Margen)</th>
                <th>${esc(appChannel.shortName)} (Precio / Margen)</th>
                <th>Semáforo App</th>
                <th>Precio Sugerido</th>
              </tr>
            </thead>
            <tbody>
              ${state.dishes.map((d) => {
                const s = E.analyzeDishOnChannel(d, salonChannel, state);
                const a = E.analyzeDishOnChannel(d, appChannel, state);
                return `
                  <tr style="cursor:pointer" class="row-select-dish" data-dish-id="${esc(d.id)}">
                    <td><strong>${esc(d.name)}</strong></td>
                    <td class="tabular">${E.formatCOP(a.ingredientCost)}</td>
                    <td class="tabular">${E.formatCOP(s.price)} • <strong style="color:${s.activeProfit >= 0 ? "var(--green)" : "var(--red)"}">${E.formatPct(s.activeMarginPct)}</strong></td>
                    <td class="tabular">${E.formatCOP(a.price)} • <strong style="color:${a.activeProfit >= 0 ? "var(--text)" : "var(--red)"}">${E.formatPct(a.activeMarginPct)}</strong></td>
                    <td><span class="sem-badge ${a.semaphore.badgeClass}">${a.semaphore.label}</span></td>
                    <td class="tabular"><strong>${a.recommendedPrice ? E.formatCOP(a.recommendedPrice) : "Combo"}</strong></td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;

    // Bind events for Semáforo view
    document.getElementById("sel-dish").addEventListener("change", (e) => {
      selectedDishId = e.target.value;
      render();
    });
    document.getElementById("sel-app-channel").addEventListener("change", (e) => {
      selectedAppChannelId = e.target.value;
      render();
    });
    document.getElementById("inp-dish-packaging").addEventListener("change", (e) => {
      dish.packagingCost = Math.max(0, Number(e.target.value) || 0);
      saveState();
      render();
    });
    document.getElementById("inp-dish-app-price").addEventListener("change", (e) => {
      dish.prices[appChannel.id] = Math.max(0, Number(e.target.value) || 0);
      saveState();
      render();
    });
    document.getElementById("inp-salon-price-inline")?.addEventListener("change", (e) => {
      dish.prices[salonChannel.id] = Math.max(0, Number(e.target.value) || 0);
      saveState();
      render();
    });
    document.getElementById("link-edit-recipe").addEventListener("click", (e) => {
      e.preventDefault();
      selectedManageDishId = dish.id;
      switchView("platos");
    });
    document.getElementById("btn-apply-reco-price")?.addEventListener("click", (e) => {
      const p = Number(e.currentTarget.dataset.price);
      dish.prices[appChannel.id] = p;
      saveState();
      showToast(`Precio actualizado a ${E.formatCOP(p)} en ${appChannel.shortName}`);
      render();
    });
    document.getElementById("btn-go-combos").addEventListener("click", () => switchView("combos"));
    document.getElementById("slider-volume").addEventListener("input", (e) => {
      volumeSimOrders = Number(e.target.value);
      const netImpact = appRes.activeProfit * volumeSimOrders;
      const salonImpact = salonRes.activeProfit * volumeSimOrders;
      document.getElementById("lbl-volume").textContent = volumeSimOrders;
      document.getElementById("vol-units-copy").textContent = volumeSimOrders;
      document.getElementById("vol-gross").textContent = E.formatCOP(appRes.price * volumeSimOrders);
      document.getElementById("vol-fee").textContent = `-${E.formatCOP(appRes.totalChannelFee * volumeSimOrders)}`;
      const netEl = document.getElementById("vol-net");
      netEl.textContent = E.formatCOP(netImpact);
      netEl.style.color = netImpact >= 0 ? "var(--green)" : "var(--red)";
      document.getElementById("vol-salon").textContent = E.formatCOP(salonImpact);
      const badgeEl = document.getElementById("vol-badge");
      badgeEl.textContent = `Impacto mensual: ${E.formatCOP(netImpact)}`;
      badgeEl.className = `sem-badge ${netImpact >= 0 ? "sem-green" : "sem-red"}`;
    });
    container.querySelectorAll(".row-select-dish").forEach((row) => {
      row.addEventListener("click", () => {
        selectedDishId = row.dataset.dishId;
        render();
      });
    });
  }

  function renderComparisonCard(res, extraClass, title, isSalon) {
    const p = Math.max(1, res.price);
    const pctIng = Math.max(0, (res.ingredientCost / p) * 100);
    const pctPack = Math.max(0, (res.packagingCost / p) * 100);
    const pctFee = Math.max(0, (res.totalChannelFee / p) * 100);
    const pctFixed = state.includeFixedCosts ? Math.max(0, (res.fixedCostAllocation / p) * 100) : 0;
    const pctProfit = Math.max(0, res.activeMarginPct);

    return `
      <div class="compare-card ${extraClass}">
        <div class="compare-head">
          <h3>${esc(title)}</h3>
          <span class="sem-badge ${res.semaphore.badgeClass}">${E.formatPct(res.activeMarginPct)} ${state.includeFixedCosts ? "Neto" : "Bruto"}</span>
        </div>

        <div class="breakdown-list">
          <div class="breakdown-row">
            <span>Precio de venta</span>
            ${isSalon
              ? `<input type="number" id="inp-salon-price-inline" class="input-sm tabular" style="width:110px;text-align:right;font-weight:700" value="${res.price}" step="500" />`
              : `<strong class="amt">${E.formatCOP(res.price)}</strong>`}
          </div>
          <div class="breakdown-row minus">
            <span>- Ingredientes (receta)</span>
            <span class="amt">-${E.formatCOP(res.ingredientCost)}</span>
          </div>
          ${res.channel.usesPackaging ? `
            <div class="breakdown-row minus">
              <span>- Empaque / Desechables</span>
              <span class="amt">-${E.formatCOP(res.packagingCost)}</span>
            </div>` : ""}
          ${res.totalChannelFee > 0 ? `
            <div class="breakdown-row minus">
              <span>- Comisión (${E.formatPct(res.rates.baseRate * 100)}) + IVA (${E.formatPct(res.rates.ivaOnCommissionRate * 100, 2)}) ${res.hiddenFeesAmt > 0 ? "+ Otros" : ""}</span>
              <span class="amt">-${E.formatCOP(res.totalChannelFee)}</span>
            </div>` : ""}

          <div class="breakdown-row divider">
            <span>Margen Bruto</span>
            <span class="amt" style="color:${res.grossProfit >= 0 ? "var(--text)" : "var(--red)"}">
              ${E.formatCOP(res.grossProfit)} (${E.formatPct(res.grossMarginPct)})
            </span>
          </div>

          <div class="breakdown-row minus" style="${state.includeFixedCosts ? "" : "opacity:0.55"}">
            <span>- Gastos fijos prorrateados (Arriendo, Nómina, EPM)</span>
            <span class="amt">-${E.formatCOP(res.fixedCostAllocation)}</span>
          </div>

          <div class="breakdown-row sub-net">
            <span>Utilidad Neta Real por plato</span>
            <span class="amt" style="color:${res.netProfit >= 0 ? "var(--green)" : "var(--red)"}">
              ${E.formatCOP(res.netProfit)} (${E.formatPct(res.netMarginPct)})
            </span>
          </div>
        </div>

        <div style="margin-top:auto;">
          <div style="font-size:0.75rem;color:var(--text-soft);margin-bottom:5px;">Distribución de cada peso vendido:</div>
          <div class="bar-track" title="Ingredientes / Empaque / Canal / Gastos Fijos / Ganancia">
            <div class="bar-seg" style="width:${pctIng}%;background:#64748b" title="Ingredientes"></div>
            <div class="bar-seg" style="width:${pctPack}%;background:#94a3b8" title="Empaque"></div>
            <div class="bar-seg" style="width:${pctFee}%;background:#ef4444" title="Comisión Canal"></div>
            <div class="bar-seg" style="width:${pctFixed}%;background:#f59e0b" title="Gastos Fijos"></div>
            <div class="bar-seg" style="width:${pctProfit}%;background:#22c55e" title="Ganancia"></div>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;font-size:0.72rem;color:var(--text-soft);margin-top:6px;">
            <span>■ Insumos</span>
            ${res.channel.usesPackaging ? "<span>■ Empaque</span>" : ""}
            ${res.totalChannelFee > 0 ? '<span style="color:#ef4444">■ Canal/App</span>' : ""}
            ${state.includeFixedCosts ? '<span style="color:#d97706">■ Fijos</span>' : ""}
            <span style="color:#16a34a">■ Utilidad</span>
          </div>
        </div>
      </div>
    `;
  }

  /* =========================================================
     2. PLATOS E INGREDIENTES (Escandallo)
     ========================================================= */
  function renderPlatosView(container) {
    const dish = state.dishes.find((d) => d.id === selectedManageDishId) || state.dishes[0];
    if (dish) selectedManageDishId = dish.id;
    const ingMap = E.getIngredientMap(state);

    container.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Carta de Platos</h3>
              <p class="card-sub">Selecciona un plato para editar su receta o crea uno nuevo.</p>
            </div>
            <button class="btn-primary btn-sm" id="btn-new-dish">+ Nuevo Plato</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Plato</th>
                  <th>Costo Receta</th>
                  <th>Empaque</th>
                  <th>Salón / Rappi</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                ${state.dishes.map((d) => {
                  const ingCost = E.getDishIngredientCost(d, state);
                  const active = dish && d.id === dish.id;
                  return `
                    <tr style="background:${active ? "var(--accent-soft)" : "transparent"};cursor:pointer" class="dish-pick" data-id="${esc(d.id)}">
                      <td><strong>${esc(d.name)}</strong><div class="card-sub">${esc(d.category)}</div></td>
                      <td class="tabular">${E.formatCOP(ingCost)}</td>
                      <td class="tabular">${E.formatCOP(d.packagingCost)}</td>
                      <td class="tabular">${E.formatCOP(d.prices.salon)} / ${E.formatCOP(d.prices.rappi)}</td>
                      <td>
                        ${state.dishes.length > 1 ? `<button class="btn-danger-soft btn-del-dish" data-id="${esc(d.id)}">✕</button>` : ""}
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          ${dish ? `
            <div class="card-header">
              <div>
                <h3 class="card-title">Receta y Precios: ${esc(dish.name)}</h3>
                <p class="card-sub">Costo total de ingredientes: <strong>${E.formatCOP(E.getDishIngredientCost(dish, state))}</strong></p>
              </div>
              <button class="btn-secondary btn-sm" id="btn-analyze-this">🚦 Ver en Semáforo</button>
            </div>

            <div class="grid-2" style="margin-bottom:14px;">
              <div>
                <label class="card-sub">Nombre del plato</label>
                <input class="input-sm full-width" id="ed-dish-name" value="${esc(dish.name)}" />
              </div>
              <div>
                <label class="card-sub">Costo de empaque (COP)</label>
                <input type="number" class="input-sm full-width" id="ed-dish-pack" value="${dish.packagingCost}" step="100" />
              </div>
              <div>
                <label class="card-sub">Precio en Salón</label>
                <input type="number" class="input-sm full-width" id="ed-price-salon" value="${dish.prices.salon || 0}" step="500" />
              </div>
              <div>
                <label class="card-sub">Precio en Rappi</label>
                <input type="number" class="input-sm full-width" id="ed-price-rappi" value="${dish.prices.rappi || 0}" step="500" />
              </div>
              <div>
                <label class="card-sub">Precio en DiDi Food</label>
                <input type="number" class="input-sm full-width" id="ed-price-didi" value="${dish.prices.didi || 0}" step="500" />
              </div>
              <div>
                <label class="card-sub">Precio Domicilio Propio</label>
                <input type="number" class="input-sm full-width" id="ed-price-propio" value="${dish.prices.propio || 0}" step="500" />
              </div>
            </div>

            <h4 style="font-size:0.9rem;margin-bottom:8px;">Ingredientes de la receta</h4>
            <div class="table-wrap" style="margin-bottom:12px;">
              <table>
                <thead>
                  <tr>
                    <th>Ingrediente</th>
                    <th>Cantidad</th>
                    <th>Subtotal</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  ${dish.recipe.map((r, idx) => {
                    const ing = ingMap[r.ingredientId];
                    const sub = ing ? ing.cost * r.qty : 0;
                    return `
                      <tr>
                        <td>${ing ? esc(ing.name) : "Insumo eliminado"} <span class="card-sub">(${ing ? E.formatCOP(ing.cost) : ""})</span></td>
                        <td><input type="number" class="input-sm ing-qty-input" data-idx="${idx}" value="${r.qty}" min="0.1" step="0.25" style="width:70px" /></td>
                        <td class="tabular"><strong>${E.formatCOP(sub)}</strong></td>
                        <td><button class="btn-danger-soft btn-rem-ing" data-idx="${idx}">Quitar</button></td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>

            <div style="display:flex;gap:8px;align-items:center;">
              <select id="sel-add-ing" class="input-sm" style="flex:1">
                ${state.ingredients.map((i) => `<option value="${esc(i.id)}">${esc(i.name)} (${E.formatCOP(i.cost)})</option>`).join("")}
              </select>
              <button class="btn-primary btn-sm" id="btn-add-ing-to-dish">+ Agregar ingrediente</button>
            </div>
          ` : "<p>Selecciona un plato.</p>"}
        </div>
      </div>
    `;

    container.querySelectorAll(".dish-pick").forEach((row) => {
      row.addEventListener("click", (e) => {
        if (e.target.classList.contains("btn-del-dish")) return;
        selectedManageDishId = row.dataset.id;
        render();
      });
    });

    container.querySelectorAll(".btn-del-dish").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = btn.dataset.id;
        state.dishes = state.dishes.filter((d) => d.id !== id);
        if (selectedDishId === id) selectedDishId = state.dishes[0]?.id || "";
        if (selectedManageDishId === id) selectedManageDishId = state.dishes[0]?.id || "";
        saveState();
        render();
      });
    });

    document.getElementById("btn-new-dish").addEventListener("click", () => {
      const id = `dish-${Date.now()}`;
      const defaultIng = state.ingredients[0]?.id;
      state.dishes.push({
        id,
        name: "Nuevo Plato Especial",
        category: "Platos Fuertes",
        packagingCost: 1800,
        monthlyUnits: 150,
        competitorAvgSalon: 26000,
        competitorAvgApp: 32000,
        prices: { salon: 25000, rappi: 29000, didi: 28500, propio: 26000 },
        recipe: defaultIng ? [{ ingredientId: defaultIng, qty: 1 }] : []
      });
      selectedManageDishId = id;
      saveState();
      showToast("Plato creado. Ajusta sus ingredientes y precios.");
      render();
    });

    if (dish) {
      document.getElementById("btn-analyze-this").addEventListener("click", () => {
        selectedDishId = dish.id;
        switchView("semaforo");
      });
      document.getElementById("ed-dish-name").addEventListener("change", (e) => {
        dish.name = e.target.value.trim() || dish.name;
        saveState();
        render();
      });
      document.getElementById("ed-dish-pack").addEventListener("change", (e) => {
        dish.packagingCost = Math.max(0, Number(e.target.value) || 0);
        saveState();
        render();
      });
      ["salon", "rappi", "didi", "propio"].forEach((cid) => {
        document.getElementById(`ed-price-${cid}`).addEventListener("change", (e) => {
          dish.prices[cid] = Math.max(0, Number(e.target.value) || 0);
          saveState();
          render();
        });
      });
      container.querySelectorAll(".ing-qty-input").forEach((inp) => {
        inp.addEventListener("change", (e) => {
          const idx = Number(e.target.dataset.idx);
          dish.recipe[idx].qty = Math.max(0.1, Number(e.target.value) || 1);
          saveState();
          render();
        });
      });
      container.querySelectorAll(".btn-rem-ing").forEach((btn) => {
        btn.addEventListener("click", () => {
          dish.recipe.splice(Number(btn.dataset.idx), 1);
          saveState();
          render();
        });
      });
      document.getElementById("btn-add-ing-to-dish").addEventListener("click", () => {
        const ingId = document.getElementById("sel-add-ing").value;
        const existing = dish.recipe.find((r) => r.ingredientId === ingId);
        if (existing) existing.qty += 1;
        else dish.recipe.push({ ingredientId: ingId, qty: 1 });
        saveState();
        render();
      });
    }
  }

  /* =========================================================
     3. GASTOS FIJOS (Servicios, Nómina, Arriendo)
     ========================================================= */
  function renderGastosView(container) {
    const totalFixed = E.getTotalMonthlyFixedCosts(state);
    const fixedPerDish = E.getFixedCostPerDish(state);

    container.innerHTML = `
      <div class="grid-3">
        <div class="kpi-box">
          <span class="kpi-label">Total Gastos Fijos / Mes</span>
          <span class="kpi-value tabular">${E.formatCOP(totalFixed)}</span>
          <span class="kpi-foot">Arriendo, nómina, servicios EPM y operación</span>
        </div>
        <div class="kpi-box">
          <span class="kpi-label">Platos vendidos al mes (estimado)</span>
          <div class="kpi-input-inline">
            <input type="number" id="inp-monthly-plates" value="${state.monthlyPlatesEstimate}" min="50" step="50" />
          </div>
          <span class="kpi-foot">Entre Salón y Apps (~${Math.round(state.monthlyPlatesEstimate / 30)} platos/día)</span>
        </div>
        <div class="kpi-box">
          <span class="kpi-label">Costo Fijo Prorrateado por Plato</span>
          <span class="kpi-value tabular" style="color:var(--accent)">${E.formatCOP(fixedPerDish)}</span>
          <span class="kpi-foot">Lo que cada plato debe absorber para no quebrar</span>
        </div>
      </div>

      <section class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Detalle de Gastos Fijos Mensuales</h3>
            <p class="card-sub">Edita los valores reales de tu restaurante en Medellín o agrega nuevos rubros.</p>
          </div>
          <button class="btn-primary btn-sm" id="btn-add-fixed">+ Agregar gasto fijo</button>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Concepto</th>
                <th>Categoría</th>
                <th>Valor Mensual (COP)</th>
                <th>Peso %</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${state.fixedCosts.map((fc, idx) => `
                <tr>
                  <td><input class="input-sm fc-name" data-idx="${idx}" value="${esc(fc.name)}" style="width:100%;min-width:220px" /></td>
                  <td>
                    <select class="input-sm fc-cat" data-idx="${idx}">
                      ${["Infraestructura", "Personal", "Servicios", "Operación"].map((cat) =>
                        `<option value="${cat}" ${fc.category === cat ? "selected" : ""}>${cat}</option>`
                      ).join("")}
                    </select>
                  </td>
                  <td><input type="number" class="input-sm tabular fc-amt" data-idx="${idx}" value="${fc.amount}" step="50000" style="width:140px" /></td>
                  <td class="tabular">${totalFixed > 0 ? E.formatPct((fc.amount / totalFixed) * 100) : "0%"}</td>
                  <td><button class="btn-danger-soft fc-del" data-idx="${idx}">Eliminar</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;

    document.getElementById("inp-monthly-plates").addEventListener("change", (e) => {
      state.monthlyPlatesEstimate = Math.max(1, Number(e.target.value) || 1);
      saveState();
      render();
    });
    document.getElementById("btn-add-fixed").addEventListener("click", () => {
      state.fixedCosts.push({
        id: `fc-${Date.now()}`,
        name: "Nuevo gasto fijo mensual",
        category: "Operación",
        amount: 500000
      });
      saveState();
      render();
    });
    container.querySelectorAll(".fc-name").forEach((el) => {
      el.addEventListener("change", (e) => {
        state.fixedCosts[Number(e.target.dataset.idx)].name = e.target.value;
        saveState();
        render();
      });
    });
    container.querySelectorAll(".fc-cat").forEach((el) => {
      el.addEventListener("change", (e) => {
        state.fixedCosts[Number(e.target.dataset.idx)].category = e.target.value;
        saveState();
        render();
      });
    });
    container.querySelectorAll(".fc-amt").forEach((el) => {
      el.addEventListener("change", (e) => {
        state.fixedCosts[Number(e.target.dataset.idx)].amount = Math.max(0, Number(e.target.value) || 0);
        saveState();
        render();
      });
    });
    container.querySelectorAll(".fc-del").forEach((el) => {
      el.addEventListener("click", (e) => {
        state.fixedCosts.splice(Number(e.target.dataset.idx), 1);
        saveState();
        render();
      });
    });
  }

  /* =========================================================
     4. CANALES Y COMISIONES
     ========================================================= */
  function renderCanalesView(container) {
    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Estructura de Comisiones y Costos Ocultos por Canal</h3>
            <p class="card-sub">En Colombia, sobre la comisión de la App se cobra el 19% de IVA. Adicionalmente, pautas y promociones aumentan el descuento real.</p>
          </div>
        </div>

        <div class="grid-2">
          ${state.channels.map((ch, idx) => {
            const rates = E.getChannelEffectiveRates(ch);
            return `
              <div class="card" style="border-top:4px solid ${ch.color}">
                <div class="compare-head">
                  <h3>${esc(ch.name)}</h3>
                  <span class="sem-badge ${rates.totalPct > 20 ? "sem-red" : "sem-green"}">
                    Descuento total: ${E.formatPct(rates.totalPct, 2)}
                  </span>
                </div>
                <p class="card-sub" style="margin-bottom:12px;">${esc(ch.notes)}</p>

                <div class="grid-2" style="gap:10px;">
                  <div>
                    <label class="card-sub">Comisión base (%)</label>
                    <input type="number" class="input-sm full-width ch-field" data-idx="${idx}" data-field="baseCommissionPct" value="${ch.baseCommissionPct}" step="0.5" min="0" max="60" />
                  </div>
                  <div>
                    <label class="card-sub">IVA sobre comisión (%)</label>
                    <input type="number" class="input-sm full-width ch-field" data-idx="${idx}" data-field="ivaOnCommissionPct" value="${ch.ivaOnCommissionPct}" step="1" min="0" max="30" />
                  </div>
                  <div>
                    <label class="card-sub">Pasarela / Datáfono (%)</label>
                    <input type="number" class="input-sm full-width ch-field" data-idx="${idx}" data-field="paymentGatewayPct" value="${ch.paymentGatewayPct}" step="0.5" min="0" max="15" />
                  </div>
                  <div>
                    <label class="card-sub">Pauta / Ads / Promos (%)</label>
                    <input type="number" class="input-sm full-width ch-field" data-idx="${idx}" data-field="adsAndPromoPct" value="${ch.adsAndPromoPct}" step="1" min="0" max="40" />
                  </div>
                  <div>
                    <label class="card-sub">Cargo fijo por pedido (COP)</label>
                    <input type="number" class="input-sm full-width ch-field" data-idx="${idx}" data-field="fixedOrderFee" value="${ch.fixedOrderFee}" step="500" min="0" />
                  </div>
                  <div style="display:flex;align-items:flex-end;">
                    <label class="toggle-pill" style="width:100%;">
                      <input type="checkbox" class="ch-pack" data-idx="${idx}" ${ch.usesPackaging ? "checked" : ""} />
                      <span>Usa empaque desechable</span>
                    </label>
                  </div>
                </div>

                ${ch.type === "app" ? `
                  <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;">
                    <button class="btn-secondary btn-sm btn-sim-ads" data-idx="${idx}" data-val="8">Simular Pauta Ads (+8%)</button>
                    <button class="btn-secondary btn-sm btn-sim-ads" data-idx="${idx}" data-val="0">Quitar pauta (0%)</button>
                  </div>
                ` : ""}
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;

    container.querySelectorAll(".ch-field").forEach((el) => {
      el.addEventListener("change", (e) => {
        const idx = Number(e.target.dataset.idx);
        const field = e.target.dataset.field;
        state.channels[idx][field] = Math.max(0, Number(e.target.value) || 0);
        saveState();
        render();
      });
    });

    container.querySelectorAll(".ch-pack").forEach((el) => {
      el.addEventListener("change", (e) => {
        const idx = Number(e.target.dataset.idx);
        state.channels[idx].usesPackaging = e.target.checked;
        saveState();
        render();
      });
    });

    container.querySelectorAll(".btn-sim-ads").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.idx);
        state.channels[idx].adsAndPromoPct = Number(btn.dataset.val);
        saveState();
        showToast(`Pauta actualizada en ${state.channels[idx].shortName}`);
        render();
      });
    });
  }

  /* =========================================================
     5. COMPRAS Y PROVEEDORES (Actualización en cascada)
     ========================================================= */
  function renderComprasView(container) {
    container.innerHTML = `
      <section class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Insumos, Proveedores y Precios Actualizados</h3>
            <p class="card-sub">Cuando cambias el precio de un ingrediente aquí, se actualizan automáticamente todos los platos y el Semáforo.</p>
          </div>
          <button class="btn-primary btn-sm" id="btn-add-ing">+ Nuevo insumo</button>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Ingrediente / Insumo</th>
                <th>Unidad / Porción</th>
                <th>Proveedor</th>
                <th>Costo Actualizado (COP)</th>
                <th>Última act.</th>
              </tr>
            </thead>
            <tbody>
              ${state.ingredients.map((ing, idx) => `
                <tr>
                  <td><input class="input-sm ing-name" data-idx="${idx}" value="${esc(ing.name)}" style="width:100%;min-width:210px" /></td>
                  <td><input class="input-sm ing-unit" data-idx="${idx}" value="${esc(ing.unit)}" style="width:130px" /></td>
                  <td><input class="input-sm ing-sup" data-idx="${idx}" value="${esc(ing.supplier)}" style="width:190px" /></td>
                  <td><input type="number" class="input-sm tabular ing-cost" data-idx="${idx}" value="${ing.cost}" step="50" style="width:110px;font-weight:700" /></td>
                  <td class="card-sub tabular">${esc(ing.updatedAt || "Hoy")}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;

    document.getElementById("btn-add-ing").addEventListener("click", () => {
      state.ingredients.unshift({
        id: `ing-${Date.now()}`,
        name: "Nuevo ingrediente",
        unit: "porción",
        cost: 1500,
        supplier: "Plaza Minorista",
        updatedAt: new Date().toISOString().slice(0, 10)
      });
      saveState();
      render();
    });

    const bindField = (cls, key, isNum = false) => {
      container.querySelectorAll(cls).forEach((el) => {
        el.addEventListener("change", (e) => {
          const idx = Number(e.target.dataset.idx);
          state.ingredients[idx][key] = isNum ? Math.max(0, Number(e.target.value) || 0) : e.target.value;
          state.ingredients[idx].updatedAt = new Date().toISOString().slice(0, 10);
          saveState();
          if (isNum) showToast("Costo actualizado en toda la carta.");
          render();
        });
      });
    };

    bindField(".ing-name", "name");
    bindField(".ing-unit", "unit");
    bindField(".ing-sup", "supplier");
    bindField(".ing-cost", "cost", true);
  }

  /* =========================================================
     6. CREADOR DE COMBOS RENTABLES
     ========================================================= */
  function renderCombosView(container) {
    const appChannels = state.channels.filter((c) => c.type === "app");

    container.innerHTML = `
      <section class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">¿Por qué vender en Combo en Apps?</h3>
            <p class="card-sub">Al incluir bebidas de alto margen o vender por parejas, diluyes el costo de empaque y gastos fijos por pedido, convirtiendo un plato en 🔴 Rojo o 🟡 Amarillo en 🟢 Verde.</p>
          </div>
        </div>

        <div class="grid-2">
          ${state.combos.map((combo, idx) => {
            const res = E.analyzeCombo(combo, state);
            const badge = res.status === "green" ? "sem-green" : res.status === "yellow" ? "sem-yellow" : "sem-red";
            const label = res.status === "green" ? "🟢 Combo Rentable" : res.status === "yellow" ? "🟡 Ajustar Precio" : "🔴 No Rentable";
            return `
              <div class="card" style="background:var(--surface-alt)">
                <div class="compare-head">
                  <div>
                    <h3>${esc(combo.name)}</h3>
                    <p class="card-sub">${esc(combo.description)}</p>
                  </div>
                  <span class="sem-badge ${badge}">${label}</span>
                </div>

                <div class="breakdown-list">
                  <div class="breakdown-row">
                    <span>Incluye:</span>
                    <span style="text-align:right;font-size:0.82rem;">${res.includedDishes.map((d) => esc(d.name)).join(" + ")}</span>
                  </div>
                  <div class="breakdown-row">
                    <span>Canal App:</span>
                    <select class="input-sm combo-channel" data-idx="${idx}">
                      ${appChannels.map((c) => `<option value="${esc(c.id)}" ${c.id === combo.channelId ? "selected" : ""}>${esc(c.name)}</option>`).join("")}
                    </select>
                  </div>
                  <div class="breakdown-row">
                    <span>Precio en App:</span>
                    <input type="number" class="input-sm tabular combo-price" data-idx="${idx}" value="${combo.appPrice}" step="500" style="width:120px;font-weight:700" />
                  </div>
                  <div class="breakdown-row minus">
                    <span>- Ingredientes totales</span>
                    <span class="amt">-${E.formatCOP(res.totalIngredients)}</span>
                  </div>
                  <div class="breakdown-row minus">
                    <span>- Empaque grupal</span>
                    <span class="amt">-${E.formatCOP(res.packaging)}</span>
                  </div>
                  <div class="breakdown-row minus">
                    <span>- Comisión App + IVA</span>
                    <span class="amt">-${E.formatCOP(res.totalChannelFee)}</span>
                  </div>
                  <div class="breakdown-row minus">
                    <span>- Gastos fijos asignados</span>
                    <span class="amt">-${E.formatCOP(res.fixedAllocated)}</span>
                  </div>
                  <div class="breakdown-row sub-net" style="background:#fff">
                    <span>${state.includeFixedCosts ? "Utilidad Neta del Combo" : "Margen Bruto del Combo"}</span>
                    <span class="amt" style="color:${res.activeProfit >= 0 ? "var(--green)" : "var(--red)"}">
                      ${E.formatCOP(res.activeProfit)} (${E.formatPct(res.activeMarginPct)})
                    </span>
                  </div>
                </div>

                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span class="card-sub">Precio sugerido para ${state.desiredMarginPct}%: <strong>${res.recommendedAppPrice ? E.formatCOP(res.recommendedAppPrice) : "N/A"}</strong></span>
                  ${res.recommendedAppPrice && res.recommendedAppPrice !== combo.appPrice
                    ? `<button class="btn-primary btn-sm btn-apply-combo" data-idx="${idx}" data-price="${res.recommendedAppPrice}">Aplicar ${E.formatCOP(res.recommendedAppPrice)}</button>`
                    : ""}
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </section>

      <!-- Constructor rápido de nuevo combo -->
      <section class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">🛠️ Armar Nuevo Combo Personalizado</h3>
            <p class="card-sub">Combina un plato fuerte con una bebida o acompañamiento y prueba al instante si mejora el semáforo.</p>
          </div>
        </div>
        <div class="grid-4">
          <div>
            <label class="card-sub">Nombre del combo</label>
            <input id="new-combo-name" class="input-sm full-width" value="Combo Ajiaco + Limonada" />
          </div>
          <div>
            <label class="card-sub">Plato principal</label>
            <select id="new-combo-d1" class="input-sm full-width">
              ${state.dishes.map((d) => `<option value="${esc(d.id)}" ${d.id === "dish-ajiaco" ? "selected" : ""}>${esc(d.name)}</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="card-sub">Acompañamiento / Bebida</label>
            <select id="new-combo-d2" class="input-sm full-width">
              ${state.dishes.map((d) => `<option value="${esc(d.id)}" ${d.id === "dish-limonada" ? "selected" : ""}>${esc(d.name)}</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="card-sub">Precio sugerido en Rappi (COP)</label>
            <div style="display:flex;gap:8px;">
              <input type="number" id="new-combo-price" class="input-sm" value="39000" step="500" style="width:110px" />
              <button class="btn-primary btn-sm" id="btn-create-combo">+ Crear</button>
            </div>
          </div>
        </div>
      </section>
    `;

    container.querySelectorAll(".combo-channel").forEach((el) => {
      el.addEventListener("change", (e) => {
        state.combos[Number(e.target.dataset.idx)].channelId = e.target.value;
        saveState();
        render();
      });
    });
    container.querySelectorAll(".combo-price").forEach((el) => {
      el.addEventListener("change", (e) => {
        state.combos[Number(e.target.dataset.idx)].appPrice = Math.max(0, Number(e.target.value) || 0);
        saveState();
        render();
      });
    });
    container.querySelectorAll(".btn-apply-combo").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.idx);
        state.combos[idx].appPrice = Number(btn.dataset.price);
        saveState();
        render();
      });
    });
    document.getElementById("btn-create-combo").addEventListener("click", () => {
      const name = document.getElementById("new-combo-name").value.trim() || "Combo Personalizado";
      const d1 = document.getElementById("new-combo-d1").value;
      const d2 = document.getElementById("new-combo-d2").value;
      const price = Math.max(0, Number(document.getElementById("new-combo-price").value) || 35000);
      state.combos.push({
        id: `combo-${Date.now()}`,
        name,
        description: "Combo creado para optimizar rentabilidad en plataformas.",
        dishIds: [d1, d2],
        sharedPackagingCost: 2300,
        appPrice: price,
        salonPrice: Math.round(price * 0.8),
        channelId: "rappi"
      });
      saveState();
      showToast("Combo agregado y evaluado.");
      render();
    });
  }

  /* =========================================================
     7. PRECIOS Y COMPETIDORES (Medellín)
     ========================================================= */
  function renderCompetenciaView(container) {
    const rappi = state.channels.find((c) => c.id === "rappi") || state.channels[1];

    container.innerHTML = `
      <section class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Referencia de Precios en Medellín vs. Tu Precio Óptimo</h3>
            <p class="card-sub">Compara si el precio que necesitas para ser rentable en Apps sigue siendo competitivo en tu zona.</p>
          </div>
          <button class="btn-primary btn-sm" id="btn-add-comp">+ Agregar competidor</button>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Restaurante Competidor</th>
                <th>Zona</th>
                <th>Plato</th>
                <th>Salón Comp.</th>
                <th>Rappi Comp.</th>
                <th>Tu Precio Actual (Rappi)</th>
                <th>Tu Precio Óptimo (${state.desiredMarginPct}%)</th>
              </tr>
            </thead>
            <tbody>
              ${state.competitors.map((c) => {
                const matchDish = state.dishes.find((d) => d.name === c.dishName) || state.dishes[0];
                const analysis = matchDish ? E.analyzeDishOnChannel(matchDish, rappi, state) : null;
                const tooHigh = analysis?.recommendedPrice && analysis.recommendedPrice > c.rappiPrice * 1.1;
                return `
                  <tr>
                    <td><strong>${esc(c.name)}</strong></td>
                    <td>${esc(c.zone)}</td>
                    <td>${esc(c.dishName)}</td>
                    <td class="tabular">${E.formatCOP(c.salonPrice)}</td>
                    <td class="tabular">${E.formatCOP(c.rappiPrice)}</td>
                    <td class="tabular">${analysis ? E.formatCOP(analysis.price) : "-"}</td>
                    <td class="tabular">
                      ${analysis?.recommendedPrice
                        ? `<strong style="color:${tooHigh ? "var(--red)" : "var(--green)"}">${E.formatCOP(analysis.recommendedPrice)}</strong>
                           <div class="card-sub">${tooHigh ? "⚠️ Por encima del mercado (usar Combo)" : "✅ Competitivo"}</div>`
                        : "N/A"}
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;

    document.getElementById("btn-add-comp").addEventListener("click", () => {
      const firstDish = state.dishes[0]?.name || "Bandeja Paisa Tradicional";
      state.competitors.push({
        id: `comp-${Date.now()}`,
        name: "Nuevo Competidor Zona",
        zone: "Laureles",
        dishName: firstDish,
        salonPrice: 29000,
        rappiPrice: 35000,
        didiPrice: 33500
      });
      saveState();
      render();
    });
  }

  /* =========================================================
     7B. PEDIDOS EN VIVO — RAPPI Y DIDI FOOD (Simulación Visual)
     ========================================================= */
  function renderIntegracionesView(container) {
    const connections = state.platformConnections || {};
    const platformKeys = ["rappi", "didi"];
    const allOrders = state.appOrders || [];

    const filteredByPlatform = allOrders.filter(
      (o) => selectedOrderPlatform === "all" || o.channelId === selectedOrderPlatform
    );
    const bucketCounts = {
      actual: filteredByPlatform.filter((o) => o.bucket === "actual").length,
      reciente: filteredByPlatform.filter((o) => o.bucket === "reciente").length,
      antiguo: filteredByPlatform.filter((o) => o.bucket === "antiguo").length
    };
    const visibleOrders = filteredByPlatform.filter((o) => o.bucket === selectedOrderBucket);
    const analyzedOrders = visibleOrders.map((o) => E.analyzeOrder(o, state));

    if (!analyzedOrders.some((a) => a.order.id === selectedOrderId)) {
      selectedOrderId = analyzedOrders[0]?.order.id || "";
    }
    const activeOrderAnalysis = analyzedOrders.find((a) => a.order.id === selectedOrderId) || null;

    const totalRevenue = analyzedOrders.reduce((s, a) => s + a.revenue, 0);
    const totalNetProfit = analyzedOrders.reduce((s, a) => s + a.activeProfit, 0);
    const avgNetMarginPct = totalRevenue > 0 ? (totalNetProfit / totalRevenue) * 100 : 0;

    container.innerHTML = `
      <div class="grid-2">
        ${platformKeys.map((key) => {
          const conn = connections[key] || { channelId: key, name: key.toUpperCase(), connected: true, storeCode: "-", lastSync: "Ahora", modeLabel: "Enlace visual" };
          const ch = state.channels.find((c) => c.id === key);
          const rates = ch ? E.getChannelEffectiveRates(ch) : { totalPct: 0 };
          const isOnline = Boolean(conn.connected);
          return `
            <div class="card platform-card ${key === "rappi" ? "accent-rappi" : "accent-didi"}">
              <div class="card-header" style="margin-bottom:10px;">
                <div>
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    <h3 class="card-title">${esc(conn.name)}</h3>
                    <span class="conn-pill ${isOnline ? "conn-on" : "conn-off"}">
                      <span class="conn-dot"></span>
                      ${isOnline ? "Enlazado y conectado" : "Enlace pausado"}
                    </span>
                  </div>
                  <p class="card-sub">${esc(conn.modeLabel)} • Tienda <strong>${esc(conn.storeCode)}</strong></p>
                </div>
                <label class="toggle-pill" title="Simular conexión activa con ${esc(conn.name)}">
                  <input type="checkbox" class="toggle-platform-conn" data-key="${key}" ${isOnline ? "checked" : ""} />
                  <span>${isOnline ? "Activo" : "Pausado"}</span>
                </label>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;font-size:0.82rem;color:var(--text-muted);margin-bottom:12px;">
                <span>Última sincronización: <strong>${esc(conn.lastSync)}</strong></span>
                <span>Comisión + IVA canal: <strong>${E.formatPct(rates.totalPct, 2)}</strong></span>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="btn-secondary btn-sm btn-sync-platform" data-key="${key}">↻ Sincronizar pedidos</button>
                <button class="btn-primary btn-sm btn-sim-order" data-key="${key}">+ Simular pedido entrante</button>
              </div>
            </div>
          `;
        }).join("")}
      </div>

      <section class="grid-4">
        <div class="kpi-box">
          <span class="kpi-label">Pedidos en esta vista</span>
          <div class="kpi-value tabular">${analyzedOrders.length}</div>
          <span class="kpi-foot">${selectedOrderPlatform === "all" ? "Rappi + DiDi Food" : (selectedOrderPlatform === "rappi" ? "Solo Rappi" : "Solo DiDi Food")}</span>
        </div>
        <div class="kpi-box">
          <span class="kpi-label">Total vendido en Apps</span>
          <div class="kpi-value tabular">${E.formatCOP(totalRevenue)}</div>
          <span class="kpi-foot">Precio pagado por clientes</span>
        </div>
        <div class="kpi-box">
          <span class="kpi-label">Rentabilidad neta ($)</span>
          <div class="kpi-value tabular" style="color:${totalNetProfit >= 0 ? "var(--green)" : "var(--red)"};">${E.formatCOP(totalNetProfit)}</div>
          <span class="kpi-foot">${state.includeFixedCosts ? "Incluye gastos fijos prorrateados" : "Margen bruto sin gastos fijos"}</span>
        </div>
        <div class="kpi-box">
          <span class="kpi-label">Rentabilidad neta (%)</span>
          <div class="kpi-value tabular" style="color:${avgNetMarginPct >= state.desiredMarginPct ? "var(--green)" : (avgNetMarginPct > 5 ? "var(--yellow)" : "var(--red)")};">${E.formatPct(avgNetMarginPct)}</div>
          <span class="kpi-foot">Meta deseada: ${state.desiredMarginPct}%</span>
        </div>
      </section>

      <div class="dish-toolbar">
        <div class="tab-bar" role="tablist" aria-label="Estado temporal de pedidos">
          <button class="tab-btn ${selectedOrderBucket === "actual" ? "active" : ""}" data-bucket="actual">🟢 Pedidos actuales (${bucketCounts.actual})</button>
          <button class="tab-btn ${selectedOrderBucket === "reciente" ? "active" : ""}" data-bucket="reciente">🕒 Pedidos recientes (${bucketCounts.reciente})</button>
          <button class="tab-btn ${selectedOrderBucket === "antiguo" ? "active" : ""}" data-bucket="antiguo">🗂️ Pedidos antiguos (${bucketCounts.antiguo})</button>
        </div>
        <div class="dish-selector-group">
          <label for="sel-order-platform" style="font-size:0.85rem;font-weight:600;">Plataforma:</label>
          <select id="sel-order-platform" class="input-clean">
            <option value="all" ${selectedOrderPlatform === "all" ? "selected" : ""}>Todas (Rappi + DiDi)</option>
            <option value="rappi" ${selectedOrderPlatform === "rappi" ? "selected" : ""}>Rappi</option>
            <option value="didi" ${selectedOrderPlatform === "didi" ? "selected" : ""}>DiDi Food</option>
          </select>
        </div>
      </div>

      <section class="grid-2" style="grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);align-items:start;">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">📋 Lista interactiva de pedidos</h3>
              <p class="card-sub">Haz clic en cualquier pedido para ver cuánto te quedó neto en dinero y porcentaje.</p>
            </div>
          </div>
          ${analyzedOrders.length === 0 ? `
            <p class="card-sub">No hay pedidos en esta categoría para la plataforma seleccionada.</p>
          ` : `
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Pedido</th>
                    <th>Plataforma</th>
                    <th>Productos</th>
                    <th>Venta</th>
                    <th>Rentabilidad ($)</th>
                    <th>Rentabilidad (%)</th>
                    <th>Semáforo</th>
                  </tr>
                </thead>
                <tbody>
                  ${analyzedOrders.map((a) => {
                    const isSel = a.order.id === selectedOrderId;
                    const itemsText = a.resolvedItems.map((it) => `${it.qty}x ${it.dish.name}`).join(", ");
                    return `
                      <tr class="order-row ${isSel ? "selected-row" : ""}" data-order-id="${esc(a.order.id)}">
                        <td>
                          <strong>#${esc(a.order.id)}</strong>
                          <div style="font-size:0.74rem;color:var(--text-soft);">${esc(a.order.statusLabel)} • ${esc(a.order.timestamp)}</div>
                        </td>
                        <td>
                          <span class="app-tag ${a.channel.id === "rappi" ? "tag-rappi" : "tag-didi"}">${esc(a.channel.shortName)}</span>
                        </td>
                        <td style="max-width:210px;font-size:0.82rem;">${esc(itemsText)}</td>
                        <td class="tabular">${E.formatCOP(a.revenue)}</td>
                        <td class="tabular" style="font-weight:700;color:${a.activeProfit >= 0 ? "var(--green)" : "var(--red)"};">${E.formatCOP(a.activeProfit)}</td>
                        <td class="tabular" style="font-weight:700;">${E.formatPct(a.activeMarginPct)}</td>
                        <td><span class="sem-badge ${a.badgeClass}">${a.label}</span></td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>
          `}
        </div>

        <div class="card">
          ${activeOrderAnalysis ? `
            <div class="card-header" style="margin-bottom:10px;">
              <div>
                <h3 class="card-title">Detalle Pedido #${esc(activeOrderAnalysis.order.id)}</h3>
                <p class="card-sub">${esc(activeOrderAnalysis.channel.name)} • ${esc(activeOrderAnalysis.order.customerAlias)} • ${esc(activeOrderAnalysis.order.timestamp)}</p>
              </div>
              <span class="sem-badge ${activeOrderAnalysis.badgeClass}">${activeOrderAnalysis.label}</span>
            </div>
            <div class="breakdown-list">
              <div class="breakdown-row">
                <span>Venta cobrada en ${esc(activeOrderAnalysis.channel.shortName)}</span>
                <strong class="amt">${E.formatCOP(activeOrderAnalysis.revenue)}</strong>
              </div>
              <div class="breakdown-row minus">
                <span>- Costo de ingredientes</span>
                <span class="amt">-${E.formatCOP(activeOrderAnalysis.ingredientCost)}</span>
              </div>
              <div class="breakdown-row minus">
                <span>- Empaque del pedido</span>
                <span class="amt">-${E.formatCOP(activeOrderAnalysis.packagingCost)}</span>
              </div>
              <div class="breakdown-row minus">
                <span>- Comisión + IVA + cargos app</span>
                <span class="amt">-${E.formatCOP(activeOrderAnalysis.totalChannelFee)}</span>
              </div>
              ${state.includeFixedCosts ? `
                <div class="breakdown-row minus">
                  <span>- Gastos fijos prorrateados</span>
                  <span class="amt">-${E.formatCOP(activeOrderAnalysis.fixedCostAllocation)}</span>
                </div>
              ` : ""}
              <div class="breakdown-row divider sub-net">
                <span>Rentabilidad neta del pedido</span>
                <span class="amt" style="color:${activeOrderAnalysis.activeProfit >= 0 ? "var(--green)" : "var(--red)"};">
                  ${E.formatCOP(activeOrderAnalysis.activeProfit)} (${E.formatPct(activeOrderAnalysis.activeMarginPct)})
                </span>
              </div>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px;">
              <span class="card-sub">Estado: <strong>${esc(activeOrderAnalysis.order.statusLabel)}</strong></span>
              ${activeOrderAnalysis.order.bucket === "actual" ? `
                <button class="btn-primary btn-sm" id="btn-mark-order-delivered" data-order-id="${esc(activeOrderAnalysis.order.id)}">✓ Marcar entregado (mover a Recientes)</button>
              ` : ""}
            </div>
          ` : `
            <p class="card-sub">Selecciona un pedido de la lista para ver el desglose de rentabilidad neta.</p>
          `}
        </div>
      </section>
    `;

    container.querySelectorAll(".toggle-platform-conn").forEach((chk) => {
      chk.addEventListener("change", (e) => {
        const key = e.target.dataset.key;
        state.platformConnections[key].connected = e.target.checked;
        state.platformConnections[key].lastSync = "Ahora mismo";
        saveState();
        showToast(`${state.platformConnections[key].name}: enlace ${e.target.checked ? "activado" : "pausado"}.`);
        render();
      });
    });

    container.querySelectorAll(".btn-sync-platform").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const key = e.target.dataset.key;
        state.platformConnections[key].lastSync = "Justo ahora";
        saveState();
        showToast(`Pedidos sincronizados visualmente con ${state.platformConnections[key].name}.`);
        render();
      });
    });

    container.querySelectorAll(".btn-sim-order").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const key = e.target.dataset.key;
        const dish1 = state.dishes[Math.floor(Math.random() * state.dishes.length)] || state.dishes[0];
        const drink = state.dishes.find((d) => d.category === "Bebidas");
        const items = [{ dishId: dish1.id, qty: 1 }];
        if (drink && dish1.id !== drink.id) items.push({ dishId: drink.id, qty: 1 });
        const prefix = key === "rappi" ? "RP" : "DD";
        const newId = `${prefix}-${Math.floor(9500 + Math.random() * 490)}`;
        state.appOrders.unshift({
          id: newId,
          channelId: key,
          bucket: "actual",
          statusLabel: "Nuevo pedido",
          customerAlias: "Cliente App",
          timestamp: "Justo ahora",
          items
        });
        state.platformConnections[key].lastSync = "Justo ahora";
        selectedOrderBucket = "actual";
        selectedOrderId = newId;
        saveState();
        showToast(`Nuevo pedido #${newId} recibido desde ${state.platformConnections[key].name}.`);
        render();
      });
    });

    container.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        selectedOrderBucket = e.currentTarget.dataset.bucket;
        render();
      });
    });

    document.getElementById("sel-order-platform").addEventListener("change", (e) => {
      selectedOrderPlatform = e.target.value;
      render();
    });

    container.querySelectorAll(".order-row").forEach((row) => {
      row.addEventListener("click", (e) => {
        selectedOrderId = e.currentTarget.dataset.orderId;
        render();
      });
    });

    const deliverBtn = document.getElementById("btn-mark-order-delivered");
    if (deliverBtn) {
      deliverBtn.addEventListener("click", (e) => {
        const ord = state.appOrders.find((o) => o.id === e.target.dataset.orderId);
        if (ord) {
          ord.bucket = "reciente";
          ord.statusLabel = "Entregado";
          selectedOrderBucket = "reciente";
          selectedOrderId = ord.id;
          saveState();
          showToast(`Pedido #${ord.id} movido a Pedidos recientes.`);
          render();
        }
      });
    }
  }

  /* =========================================================
     7C. CONEXIÓN SIIGO — FACTURACIÓN ELECTRÓNICA, NOTAS Y GASTOS
     ========================================================= */
  function renderSiigoView(container) {
    const siigo = state.siigoConfig;
    const docs = siigo.documents || [];
    const filteredDocs = docs.filter((d) => selectedSiigoFilter === "all" || d.docType === selectedSiigoFilter);

    const totalBilled = docs.filter((d) => d.docType === "factura").reduce((s, d) => s + (Number(d.amount) || 0), 0);
    const totalNotesExpenses = docs.filter((d) => d.docType !== "factura").reduce((s, d) => s + (Number(d.amount) || 0), 0);

    container.innerHTML = `
      <div class="dish-toolbar">
        <div>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <strong style="font-size:1.05rem;">${esc(siigo.companyName)}</strong>
            <span class="conn-pill conn-on"><span class="conn-dot"></span> Conectado a Siigo Nube</span>
          </div>
          <p class="card-sub">NIT ${esc(siigo.companyNit)} • ${esc(siigo.accountEmail)} • ${esc(siigo.environment)}</p>
        </div>
        <button class="btn-secondary btn-sm" id="btn-siigo-test">↻ Probar enlace con Siigo</button>
      </div>

      <div class="grid-2">
        <div class="card platform-card accent-siigo">
          <div class="card-header" style="margin-bottom:10px;">
            <div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <h3 class="card-title">1. Facturación Electrónica (DIAN)</h3>
                <span class="conn-pill ${siigo.einvoice.connected ? "conn-on" : "conn-off"}">
                  <span class="conn-dot"></span>${siigo.einvoice.connected ? "Conectada" : "Pausada"}
                </span>
              </div>
              <p class="card-sub">${esc(siigo.einvoice.resolution)} • Prefijo <strong>${esc(siigo.einvoice.prefix)}</strong></p>
            </div>
            <label class="toggle-pill">
              <input type="checkbox" id="chk-siigo-einvoice" ${siigo.einvoice.connected ? "checked" : ""} />
              <span>${siigo.einvoice.connected ? "Activa" : "Pausada"}</span>
            </label>
          </div>
          <div class="breakdown-list" style="margin-bottom:12px;">
            <div class="breakdown-row">
              <span>Próximo consecutivo DIAN</span>
              <strong class="tabular">${esc(siigo.einvoice.prefix)}-${siigo.einvoice.nextNumber}</strong>
            </div>
            <div class="breakdown-row">
              <span>Facturas emitidas hoy</span>
              <strong class="tabular">${siigo.einvoice.sentToday} documentos (${E.formatCOP(totalBilled)})</strong>
            </div>
            <div class="breakdown-row">
              <span>Última sincronización</span>
              <span>${esc(siigo.einvoice.lastSync)}</span>
            </div>
          </div>
          <label class="toggle-pill" style="margin-bottom:12px;width:fit-content;">
            <input type="checkbox" id="chk-siigo-auto-apps" ${siigo.einvoice.autoEmitApps ? "checked" : ""} />
            <span>Emitir factura electrónica al cerrar pedido de Rappi/DiDi</span>
          </label>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn-primary btn-sm" id="btn-emit-einvoice">⚡ Emitir factura electrónica de prueba</button>
          </div>
        </div>

        <div class="card platform-card accent-siigo-notes">
          <div class="card-header" style="margin-bottom:10px;">
            <div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <h3 class="card-title">2. Notas Débito, Crédito y Gastos</h3>
                <span class="conn-pill ${siigo.notesExpenses.connected ? "conn-on" : "conn-off"}">
                  <span class="conn-dot"></span>${siigo.notesExpenses.connected ? "Conectada" : "Pausada"}
                </span>
              </div>
              <p class="card-sub">Centro de costos: <strong>${esc(siigo.notesExpenses.costCenter)}</strong></p>
            </div>
            <label class="toggle-pill">
              <input type="checkbox" id="chk-siigo-notes" ${siigo.notesExpenses.connected ? "checked" : ""} />
              <span>${siigo.notesExpenses.connected ? "Activa" : "Pausada"}</span>
            </label>
          </div>
          <div class="breakdown-list" style="margin-bottom:12px;">
            <div class="breakdown-row">
              <span>Documentos contables subidos este mes</span>
              <strong class="tabular">${siigo.notesExpenses.uploadedThisMonth} soportes (${E.formatCOP(totalNotesExpenses)})</strong>
            </div>
            <div class="breakdown-row">
              <span>Última carga automática</span>
              <span>${esc(siigo.notesExpenses.lastSync)}</span>
            </div>
          </div>
          <div class="siigo-form-grid">
            <select id="sel-siigo-doc-type" class="input-sm">
              <option value="nota_credito">Nota Crédito (NC)</option>
              <option value="nota_debito">Nota Débito (ND)</option>
              <option value="gasto">Gasto / Compra (DS)</option>
            </select>
            <input type="text" id="inp-siigo-party" class="input-sm" placeholder="Tercero / Proveedor" value="Carnes Antioquia S.A." />
            <input type="text" id="inp-siigo-concept" class="input-sm" placeholder="Concepto" value="Ajuste compra insumos cocina" />
            <input type="number" id="inp-siigo-amount" class="input-sm tabular" min="1000" step="1000" value="185000" />
          </div>
          <button class="btn-primary btn-sm" id="btn-upload-siigo-doc" style="margin-top:10px;">📤 Subir documento a Siigo</button>
        </div>
      </div>

      <section class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">📑 Historial de documentos enlazados con Siigo</h3>
            <p class="card-sub">Facturas electrónicas DIAN, notas crédito, notas débito y gastos sincronizados.</p>
          </div>
          <select id="sel-siigo-filter" class="input-clean">
            <option value="all" ${selectedSiigoFilter === "all" ? "selected" : ""}>Todos los documentos</option>
            <option value="factura" ${selectedSiigoFilter === "factura" ? "selected" : ""}>Facturas Electrónicas</option>
            <option value="nota_credito" ${selectedSiigoFilter === "nota_credito" ? "selected" : ""}>Notas Crédito</option>
            <option value="nota_debito" ${selectedSiigoFilter === "nota_debito" ? "selected" : ""}>Notas Débito</option>
            <option value="gasto" ${selectedSiigoFilter === "gasto" ? "selected" : ""}>Gastos / Compras</option>
          </select>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Consecutivo</th>
                <th>Tipo</th>
                <th>Tercero / NIT</th>
                <th>Concepto</th>
                <th>Valor</th>
                <th>Estado DIAN / Siigo</th>
                <th>Fecha</th>
              </tr>
            </thead>
            <tbody>
              ${filteredDocs.map((d) => {
                const badgeCls = d.docType === "factura" ? "sem-green" : (d.docType === "gasto" ? "sem-yellow" : "sem-blue");
                return `
                  <tr>
                    <td><strong>${esc(d.id)}</strong></td>
                    <td><span class="sem-badge ${badgeCls}">${esc(d.typeLabel)}</span></td>
                    <td>
                      <div>${esc(d.party)}</div>
                      <div style="font-size:0.74rem;color:var(--text-soft);">NIT ${esc(d.nit)}</div>
                    </td>
                    <td>${esc(d.concept)}</td>
                    <td class="tabular"><strong>${E.formatCOP(d.amount)}</strong></td>
                    <td><span class="conn-pill conn-on"><span class="conn-dot"></span>${esc(d.status)}</span></td>
                    <td style="font-size:0.82rem;color:var(--text-muted);">${esc(d.timestamp)}</td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;

    document.getElementById("btn-siigo-test").addEventListener("click", () => {
      siigo.einvoice.lastSync = "Justo ahora";
      siigo.notesExpenses.lastSync = "Justo ahora";
      saveState();
      showToast("Enlace con Siigo Nube y validación DIAN verificados (simulación).");
      render();
    });

    document.getElementById("chk-siigo-einvoice").addEventListener("change", (e) => {
      siigo.einvoice.connected = e.target.checked;
      saveState();
      render();
    });

    document.getElementById("chk-siigo-auto-apps").addEventListener("change", (e) => {
      siigo.einvoice.autoEmitApps = e.target.checked;
      saveState();
      showToast(e.target.checked ? "Emisión automática desde Apps activada." : "Emisión automática pausada.");
    });

    document.getElementById("chk-siigo-notes").addEventListener("change", (e) => {
      siigo.notesExpenses.connected = e.target.checked;
      saveState();
      render();
    });

    document.getElementById("btn-emit-einvoice").addEventListener("click", () => {
      const sampleOrder = (state.appOrders || [])[0];
      const orderEval = sampleOrder ? E.analyzeOrder(sampleOrder, state) : null;
      const num = siigo.einvoice.nextNumber;
      siigo.einvoice.nextNumber += 1;
      siigo.einvoice.sentToday += 1;
      siigo.einvoice.lastSync = "Justo ahora";
      siigo.documents.unshift({
        id: `${siigo.einvoice.prefix}-${num}`,
        docType: "factura",
        typeLabel: "Factura Electrónica",
        party: orderEval ? `Consumidor Final (${orderEval.channel.shortName} #${orderEval.order.id})` : "Consumidor Final",
        nit: "222222222222",
        concept: orderEval ? orderEval.resolvedItems.map((i) => `${i.qty}x ${i.dish.name}`).join(", ") : "Venta menú restaurante",
        amount: orderEval ? orderEval.revenue : 35000,
        status: "Aceptada DIAN",
        timestamp: "Justo ahora"
      });
      saveState();
      showToast(`Factura electrónica ${siigo.einvoice.prefix}-${num} emitida y aceptada (simulación).`);
      render();
    });

    document.getElementById("btn-upload-siigo-doc").addEventListener("click", () => {
      const docType = document.getElementById("sel-siigo-doc-type").value;
      const party = document.getElementById("inp-siigo-party").value.trim() || "Proveedor General";
      const concept = document.getElementById("inp-siigo-concept").value.trim() || "Registro contable";
      const amount = Math.max(0, Number(document.getElementById("inp-siigo-amount").value) || 0);
      const metaMap = {
        nota_credito: { prefix: "NC", label: "Nota Crédito", status: "Sincronizada Siigo" },
        nota_debito: { prefix: "ND", label: "Nota Débito", status: "Sincronizada Siigo" },
        gasto: { prefix: "DS", label: "Gasto / Compra", status: "Contabilizado Siigo" }
      };
      const meta = metaMap[docType] || metaMap.gasto;
      const docId = `${meta.prefix}-${Math.floor(300 + Math.random() * 699)}`;
      siigo.notesExpenses.uploadedThisMonth += 1;
      siigo.notesExpenses.lastSync = "Justo ahora";
      siigo.documents.unshift({
        id: docId,
        docType,
        typeLabel: meta.label,
        party,
        nit: "900.123.456-7",
        concept,
        amount,
        status: meta.status,
        timestamp: "Justo ahora"
      });
      saveState();
      showToast(`${meta.label} ${docId} subida a Siigo (simulación).`);
      render();
    });

    document.getElementById("sel-siigo-filter").addEventListener("change", (e) => {
      selectedSiigoFilter = e.target.value;
      render();
    });
  }

  /* =========================================================
     8. ESCÁNER DE FACTURAS IA (Modal del Boceto)
     ========================================================= */
  function openAiModal() {
    const modal = document.getElementById("ai-modal");
    const body = document.getElementById("ai-modal-body");

    body.innerHTML = `
      <p style="font-size:0.9rem;color:var(--text-muted);margin-bottom:14px;">
        Sube una foto o simula la lectura inteligente de una factura de tu proveedor. El sistema detecta alzas en insumos y recalcula automáticamente qué platos pasan a 🟡 Amarillo o 🔴 Rojo en el Semáforo.
      </p>

      <div style="margin-bottom:14px;padding:12px;border:1px dashed var(--accent);border-radius:8px;background:var(--accent-soft);">
        <label style="font-size:0.84rem;font-weight:600;display:block;margin-bottom:6px;">
          📷 Cargar imagen/PDF de factura (Simulación de captura):
        </label>
        <input type="file" id="inp-invoice-file" accept="image/*,.pdf" style="font-size:0.84rem;" />
        <p id="file-scan-feedback" class="card-sub" style="margin-top:6px;"></p>
      </div>

      <h4 style="font-size:0.9rem;margin-bottom:10px;">Facturas de ejemplo listas para procesar:</h4>

      ${state.sampleInvoices.map((inv, idx) => `
        <div class="invoice-option">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px;flex-wrap:wrap;">
            <strong>${esc(inv.title)}</strong>
            <button class="btn-primary btn-sm btn-apply-invoice" data-idx="${idx}">⚡ Aplicar precios a mi carta</button>
          </div>
          <ul style="list-style:none;font-size:0.84rem;display:flex;flex-direction:column;gap:4px;">
            ${inv.items.map((it) => {
              const diff = it.newCost - it.oldCost;
              const diffColor = diff > 0 ? "var(--red)" : "var(--green)";
              return `
                <li>
                  • ${esc(it.name)}: ${E.formatCOP(it.oldCost)} → <strong>${E.formatCOP(it.newCost)}</strong>
                  <span style="color:${diffColor};font-weight:700;">(${diff > 0 ? "+" : ""}${E.formatCOP(diff)})</span>
                </li>
              `;
            }).join("")}
          </ul>
        </div>
      `).join("")}
    `;

    modal.classList.remove("hidden");

    document.getElementById("inp-invoice-file").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      document.getElementById("file-scan-feedback").innerHTML =
        `✅ Archivo <strong>${esc(file.name)}</strong> leído. Selecciona o aplica los precios detectados abajo para actualizar el Semáforo.`;
    });

    body.querySelectorAll(".btn-apply-invoice").forEach((btn) => {
      btn.addEventListener("click", () => {
        const inv = state.sampleInvoices[Number(btn.dataset.idx)];
        let count = 0;
        for (const item of inv.items) {
          const target = state.ingredients.find((i) => i.id === item.ingredientId);
          if (target) {
            target.cost = item.newCost;
            target.updatedAt = inv.date;
            count += 1;
          }
        }
        saveState();
        modal.classList.add("hidden");
        showToast(`Factura procesada por IA: ${count} ingredientes actualizados en toda tu carta.`);
        render();
      });
    });
  }

  function switchView(view) {
    currentView = view;
    document.querySelectorAll(".nav-item").forEach((b) => {
      b.classList.toggle("active", b.dataset.view === view);
    });
    document.getElementById("sidebar").classList.remove("open");
    render();
  }

  // Global Listeners
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  document.getElementById("input-desired-margin").addEventListener("change", (e) => {
    const val = Math.min(60, Math.max(5, Number(e.target.value) || 25));
    state.desiredMarginPct = val;
    saveState();
    render();
  });

  document.getElementById("toggle-fixed-costs").addEventListener("change", (e) => {
    state.includeFixedCosts = e.target.checked;
    saveState();
    render();
  });

  document.getElementById("btn-open-ai-modal").addEventListener("click", openAiModal);
  document.getElementById("btn-close-ai-modal").addEventListener("click", () => {
    document.getElementById("ai-modal").classList.add("hidden");
  });
  document.getElementById("ai-modal").addEventListener("click", (e) => {
    if (e.target.id === "ai-modal") e.currentTarget.classList.add("hidden");
  });

  document.getElementById("btn-reset-demo").addEventListener("click", () => {
    state = deepClone(window.DEFAULT_DATA);
    selectedDishId = state.dishes[0]?.id || "";
    selectedManageDishId = state.dishes[0]?.id || "";
    selectedAppChannelId = "rappi";
    selectedOrderBucket = "actual";
    selectedOrderPlatform = "all";
    selectedOrderId = state.appOrders?.[0]?.id || "";
    selectedSiigoFilter = "all";
    saveState();
    showToast("Datos demo restaurados.");
    render();
  });

  document.getElementById("btn-mobile-menu").addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("open");
  });

  render();
})();
