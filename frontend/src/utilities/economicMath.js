export function calculateEconomicLoss({
  areaAcres = 1,
  expectedYieldPerAcre = 120,
  marketPricePerQuintal = 1800,
  estimatedLossPercent = 20,
  interventionCostINR = 2500,
}) {
  const safeArea = Math.max(0, Number(areaAcres) || 0);
  const safeYield = Math.max(0, Number(expectedYieldPerAcre) || 0);
  const safePrice = Math.max(0, Number(marketPricePerQuintal) || 0);
  const safeLossPct = Math.min(100, Math.max(0, Number(estimatedLossPercent) || 0));
  const safeCost = Math.max(0, Number(interventionCostINR) || 0);

  const grossRevenue = safeArea * safeYield * safePrice;
  const potentialLoss = grossRevenue * (safeLossPct / 100);
  const remainingRevenue = Math.max(0, grossRevenue - potentialLoss - safeCost);

  return {
    grossRevenue,
    potentialLoss,
    remainingRevenue,
    interventionCostINR: safeCost,
    estimatedLossPercent: safeLossPct,
  };
}

export function buildLossScenarios(inputs) {
  const levels = [5, 15, 25, 40, 60];
  return levels.map((pct) => {
    const calc = calculateEconomicLoss({ ...inputs, estimatedLossPercent: pct });
    return {
      lossPercent: pct,
      label: `${pct}%`,
      potentialLoss: Math.round(calc.potentialLoss),
      remainingRevenue: Math.round(calc.remainingRevenue),
    };
  });
}
