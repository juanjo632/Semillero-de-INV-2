// Motor de cálculo financiero — Semáforo de Rentabilidad

window.FinanceEngine = (() => {
  function formatCOP(value) {
    const num = Math.round(Number(value) || 0);
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      maximumFractionDigits: 0
    }).format(num);
  }

  function formatPct(value, decimals = 1) {
    const num = Number(value) || 0;
    return `${num.toFixed(decimals)}%`;
  }

  function roundToHundred(value) {
    if (!Number.isFinite(value) || value <= 0) return 0;
    return Math.ceil(value / 100) * 100;
  }

  function getTotalMonthlyFixedCosts(state) {
    return (state.fixedCosts || []).reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  }

  function getFixedCostPerDish(state) {
    const totalFixed = getTotalMonthlyFixedCosts(state);
    const totalPlates = Math.max(1, Number(state.monthlyPlatesEstimate) || 1);
    return totalFixed / totalPlates;
  }

  function getIngredientMap(state) {
    const map = {};
    for (const ing of state.ingredients || []) {
      map[ing.id] = ing;
    }
    return map;
  }

  function getDishIngredientCost(dish, state) {
    const ingMap = getIngredientMap(state);
    return (dish.recipe || []).reduce((sum, item) => {
      const ing = ingMap[item.ingredientId];
      if (!ing) return sum;
      return sum + (Number(ing.cost) || 0) * (Number(item.qty) || 0);
    }, 0);
  }

  function getChannelEffectiveRates(channel) {
    const baseRate = (Number(channel.baseCommissionPct) || 0) / 100;
    const ivaRate = (Number(channel.ivaOnCommissionPct) || 0) / 100;
    const ivaOnCommissionRate = baseRate * ivaRate;
    const gatewayRate = (Number(channel.paymentGatewayPct) || 0) / 100;
    const adsRate = (Number(channel.adsAndPromoPct) || 0) / 100;
    const totalRate = baseRate + ivaOnCommissionRate + gatewayRate + adsRate;

    return {
      baseRate,
      ivaOnCommissionRate,
      gatewayRate,
      adsRate,
      totalRate,
      totalPct: totalRate * 100,
      fixedOrderFee: Number(channel.fixedOrderFee) || 0
    };
  }

  /**
   * Evalúa un plato en un canal específico.
   * Devuelve desglose bruto, neto (con prorrateo de gastos fijos), precio recomendado y semáforo.
   */
  function analyzeDishOnChannel(dish, channel, state, customPrice = null) {
    const price = customPrice !== null ? Number(customPrice) : Number(dish.prices?.[channel.id] ?? 0);
    const ingredientCost = getDishIngredientCost(dish, state);
    const packagingCost = channel.usesPackaging ? (Number(dish.packagingCost) || 0) : 0;
    const fixedCostAllocation = getFixedCostPerDish(state);
    const activeFixedCost = state.includeFixedCosts ? fixedCostAllocation : 0;

    const rates = getChannelEffectiveRates(channel);
    const baseCommissionAmt = price * rates.baseRate;
    const ivaCommissionAmt = price * rates.ivaOnCommissionRate;
    const hiddenFeesAmt = price * (rates.gatewayRate + rates.adsRate) + rates.fixedOrderFee;
    const totalChannelFee = baseCommissionAmt + ivaCommissionAmt + hiddenFeesAmt;

    // Margen Bruto (como en el boceto: Precio - Ingredientes - Empaque - Comisión/IVA/Canal)
    const grossProfit = price - ingredientCost - packagingCost - totalChannelFee;
    const grossMarginPct = price > 0 ? (grossProfit / price) * 100 : -100;

    // Margen Neto Real (descontando además el prorrateo de arriendo, nómina y servicios)
    const netProfit = grossProfit - fixedCostAllocation;
    const netMarginPct = price > 0 ? (netProfit / price) * 100 : -100;

    // Métrica activa según preferencia del usuario
    const activeProfit = state.includeFixedCosts ? netProfit : grossProfit;
    const activeMarginPct = state.includeFixedCosts ? netMarginPct : grossMarginPct;

    const targetPct = Number(state.desiredMarginPct) || 20;
    const targetRate = targetPct / 100;

    // Cálculo del precio recomendado para alcanzar el margen deseado:
    // Profit = P * (1 - totalRate) - (ingredientCost + packagingCost + fixedOrderFee + activeFixedCost)
    // Profit / P = targetRate  =>  P = UnitCosts / (1 - totalRate - targetRate)
    const unitDirectAndFixedCosts = ingredientCost + packagingCost + rates.fixedOrderFee + activeFixedCost;
    const denominator = 1 - rates.totalRate - targetRate;
    const isTargetAchievable = denominator > 0.02;
    const recommendedPriceRaw = isTargetAchievable ? unitDirectAndFixedCosts / denominator : null;
    const recommendedPrice = recommendedPriceRaw ? roundToHundred(recommendedPriceRaw) : null;

    // Precio de equilibrio (margen 0%)
    const breakEvenDenom = 1 - rates.totalRate;
    const breakEvenPrice = breakEvenDenom > 0.02 ? roundToHundred(unitDirectAndFixedCosts / breakEvenDenom) : null;

    // Evaluación del Semáforo
    const semaphore = evaluateSemaphore({
      activeMarginPct,
      activeProfit,
      targetPct,
      price,
      recommendedPrice,
      competitorAppPrice: dish.competitorAvgApp,
      channel
    });

    return {
      dish,
      channel,
      price,
      ingredientCost,
      packagingCost,
      fixedCostAllocation,
      activeFixedCost,
      rates,
      baseCommissionAmt,
      ivaCommissionAmt,
      hiddenFeesAmt,
      totalChannelFee,
      grossProfit,
      grossMarginPct,
      netProfit,
      netMarginPct,
      activeProfit,
      activeMarginPct,
      targetPct,
      recommendedPrice,
      breakEvenPrice,
      isTargetAchievable,
      semaphore
    };
  }

  function evaluateSemaphore({ activeMarginPct, activeProfit, targetPct, price, recommendedPrice, competitorAppPrice, channel }) {
    const isApp = channel.type === "app";
    const overMarket = isApp && recommendedPrice && competitorAppPrice && recommendedPrice > competitorAppPrice * 1.15;

    if (activeProfit <= 0 || activeMarginPct <= 5) {
      let action = isApp ? "Salir de la App o subir precio" : "Ajustar precio o costos urgentes";
      let summary = activeProfit <= 0
        ? `Estás perdiendo ${formatCOP(Math.abs(activeProfit))} por cada plato vendido en ${channel.shortName}.`
        : `Margen crítico (${formatPct(activeMarginPct)}). Un leve aumento en insumos te deja en pérdida.`;

      if (isApp && recommendedPrice) {
        if (overMarket) {
          summary += ` Subir a ${formatCOP(recommendedPrice)} supera el promedio de competencia (${formatCOP(competitorAppPrice)}): vende en combo o migra a domicilio propio.`;
          action = "Salir de la App / Vender solo en Combo";
        } else {
          summary += ` Sube el precio a ${formatCOP(recommendedPrice)} para lograr ${targetPct}% de rentabilidad.`;
        }
      }

      return {
        status: "red",
        label: "ROJO — Peligro",
        action,
        summary,
        badgeClass: "sem-red"
      };
    }

    if (activeMarginPct < targetPct) {
      let action = isApp ? "Subir precio o vender en combo" : "Ajustar precio ligeramente";
      let summary = `Margen de ${formatPct(activeMarginPct)}, por debajo de tu meta (${targetPct}%).`;
      if (recommendedPrice) {
        summary += overMarket
          ? ` El precio ideal (${formatCOP(recommendedPrice)}) es alto frente al mercado (${formatCOP(competitorAppPrice)}); mejor arma un combo con bebida.`
          : ` Te recomendamos ajustar el precio a ${formatCOP(recommendedPrice)} o armar un combo.`;
      }

      return {
        status: "yellow",
        label: "AMARILLO — Precaución",
        action,
        summary,
        badgeClass: "sem-yellow"
      };
    }

    return {
      status: "green",
      label: "VERDE — Rentable",
      action: isApp ? "Quedarse en la App" : "Canal óptimo",
      summary: `¡Excelente! Obtienes ${formatCOP(activeProfit)} (${formatPct(activeMarginPct)}) por plato, superando tu meta del ${targetPct}%.`,
      badgeClass: "sem-green"
    };
  }

  /**
   * Analiza un combo para demostrar cómo diluye costos fijos y empaque en Apps.
   */
  function analyzeCombo(combo, state) {
    const channel = (state.channels || []).find((c) => c.id === combo.channelId) || state.channels[1];
    const dishMap = {};
    for (const d of state.dishes || []) dishMap[d.id] = d;

    let totalIngredients = 0;
    let mainDishCount = 0;
    const includedDishes = [];

    for (const id of combo.dishIds || []) {
      const d = dishMap[id];
      if (!d) continue;
      includedDishes.push(d);
      totalIngredients += getDishIngredientCost(d, state);
      if (d.category !== "Bebidas") mainDishCount += 1;
    }

    // En un combo, el costo fijo del local se diluye por pedido/plato principal (1x o 1.2x en vez de N bebidas)
    const fixedPerDish = getFixedCostPerDish(state);
    const fixedAllocated = state.includeFixedCosts ? fixedPerDish * Math.max(1, mainDishCount) : 0;
    const packaging = channel.usesPackaging ? (Number(combo.sharedPackagingCost) || 0) : 0;

    const price = Number(combo.appPrice) || 0;
    const rates = getChannelEffectiveRates(channel);
    const totalChannelFee = price * rates.totalRate + rates.fixedOrderFee;

    const grossProfit = price - totalIngredients - packaging - totalChannelFee;
    const grossMarginPct = price > 0 ? (grossProfit / price) * 100 : 0;
    const netProfit = grossProfit - fixedAllocated;
    const netMarginPct = price > 0 ? (netProfit / price) * 100 : 0;

    const activeProfit = state.includeFixedCosts ? netProfit : grossProfit;
    const activeMarginPct = state.includeFixedCosts ? netMarginPct : grossMarginPct;
    const targetPct = Number(state.desiredMarginPct) || 20;
    const targetRate = targetPct / 100;

    const unitCost = totalIngredients + packaging + rates.fixedOrderFee + fixedAllocated;
    const denom = 1 - rates.totalRate - targetRate;
    const recommendedAppPrice = denom > 0.02 ? roundToHundred(unitCost / denom) : null;

    let status = "green";
    if (activeProfit <= 0 || activeMarginPct <= 5) status = "red";
    else if (activeMarginPct < targetPct) status = "yellow";

    return {
      combo,
      channel,
      includedDishes,
      price,
      totalIngredients,
      packaging,
      fixedAllocated,
      totalChannelFee,
      grossProfit,
      grossMarginPct,
      netProfit,
      netMarginPct,
      activeProfit,
      activeMarginPct,
      recommendedAppPrice,
      status
    };
  }

  /**
   * Evalúa un pedido recibido por Rappi o DiDi Food con uno o varios platos.
   * Devuelve desglose financiero completo, utilidad neta ($ y %) y estado del semáforo.
   */
  function analyzeOrder(order, state) {
    const channel = (state.channels || []).find((c) => c.id === order.channelId) || state.channels[1] || state.channels[0];
    const dishMap = {};
    for (const d of state.dishes || []) dishMap[d.id] = d;

    let catalogRevenue = 0;
    let ingredientCost = 0;
    let packagingCost = 0;
    let mainDishCount = 0;
    const resolvedItems = [];

    for (const line of order.items || []) {
      const dish = dishMap[line.dishId];
      const qty = Math.max(1, Number(line.qty) || 1);
      if (!dish) continue;
      const unitPrice = Number(dish.prices?.[channel.id] ?? 0);
      const unitIng = getDishIngredientCost(dish, state);
      const unitPack = channel.usesPackaging ? (Number(dish.packagingCost) || 0) : 0;

      catalogRevenue += unitPrice * qty;
      ingredientCost += unitIng * qty;
      packagingCost += unitPack * qty;
      if (dish.category !== "Bebidas") mainDishCount += qty;
      resolvedItems.push({ dish, qty, unitPrice });
    }

    const revenue = order.customTotal !== undefined ? Number(order.customTotal) : catalogRevenue;
    const rates = getChannelEffectiveRates(channel);
    const baseCommissionAmt = revenue * rates.baseRate;
    const ivaCommissionAmt = revenue * rates.ivaOnCommissionRate;
    const hiddenFeesAmt = revenue * (rates.gatewayRate + rates.adsRate) + rates.fixedOrderFee;
    const totalChannelFee = baseCommissionAmt + ivaCommissionAmt + hiddenFeesAmt;

    const fixedPerDish = getFixedCostPerDish(state);
    const fixedCostAllocation = fixedPerDish * Math.max(1, mainDishCount);
    const activeFixedCost = state.includeFixedCosts ? fixedCostAllocation : 0;

    const grossProfit = revenue - ingredientCost - packagingCost - totalChannelFee;
    const grossMarginPct = revenue > 0 ? (grossProfit / revenue) * 100 : -100;
    const netProfit = grossProfit - fixedCostAllocation;
    const netMarginPct = revenue > 0 ? (netProfit / revenue) * 100 : -100;

    const activeProfit = state.includeFixedCosts ? netProfit : grossProfit;
    const activeMarginPct = state.includeFixedCosts ? netMarginPct : grossMarginPct;
    const targetPct = Number(state.desiredMarginPct) || 20;

    let status = "green";
    let label = "VERDE";
    let badgeClass = "sem-green";
    if (activeProfit <= 0 || activeMarginPct <= 5) {
      status = "red";
      label = "ROJO";
      badgeClass = "sem-red";
    } else if (activeMarginPct < targetPct) {
      status = "yellow";
      label = "AMARILLO";
      badgeClass = "sem-yellow";
    }

    return {
      order,
      channel,
      resolvedItems,
      revenue,
      ingredientCost,
      packagingCost,
      baseCommissionAmt,
      ivaCommissionAmt,
      hiddenFeesAmt,
      totalChannelFee,
      fixedCostAllocation,
      activeFixedCost,
      grossProfit,
      grossMarginPct,
      netProfit,
      netMarginPct,
      activeProfit,
      activeMarginPct,
      status,
      label,
      badgeClass
    };
  }

  return {
    formatCOP,
    formatPct,
    roundToHundred,
    getTotalMonthlyFixedCosts,
    getFixedCostPerDish,
    getIngredientMap,
    getDishIngredientCost,
    getChannelEffectiveRates,
    analyzeDishOnChannel,
    analyzeCombo,
    analyzeOrder
  };
})();
