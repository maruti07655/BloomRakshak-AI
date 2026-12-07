import { describe, it, expect } from 'vitest';
import { calculateEconomicLoss, buildLossScenarios } from '../utilities/economicMath.js';

describe('Economic Loss Estimator Math', () => {
  it('computes expected gross revenue, potential loss, and remaining revenue accurately', () => {
    const res = calculateEconomicLoss({
      areaAcres: 2,
      expectedYieldPerAcre: 100,
      marketPricePerQuintal: 2000,
      estimatedLossPercent: 25,
      interventionCostINR: 5000,
    });
    expect(res.grossRevenue).toBe(400000);
    expect(res.potentialLoss).toBe(100000);
    expect(res.remainingRevenue).toBe(295000);
  });

  it('clamps negative inputs and ensures remainingRevenue never drops below zero', () => {
    const res = calculateEconomicLoss({
      areaAcres: 1,
      expectedYieldPerAcre: 10,
      marketPricePerQuintal: 500,
      estimatedLossPercent: 120,
      interventionCostINR: 50000,
    });
    expect(res.estimatedLossPercent).toBe(100);
    expect(res.remainingRevenue).toBe(0);
  });

  it('generates 5 scenario comparison buckets', () => {
    const scenarios = buildLossScenarios({
      areaAcres: 1,
      expectedYieldPerAcre: 100,
      marketPricePerQuintal: 1000,
      interventionCostINR: 0,
    });
    expect(scenarios).toHaveLength(5);
    expect(scenarios[0].lossPercent).toBe(5);
    expect(scenarios[4].lossPercent).toBe(60);
  });
});
