/**
 * Deterministic finance engine — the single source of truth for all money math.
 * This is a PURE function: no side effects, no DB calls, no randomness.
 * All UI components and the future AI CFO narrate this output only.
 */

export interface FinanceInput {
  monthlyIncome: number;
  monthlyExpenses: number;
  totalLoans: number;
  monthlySavings: number;
  emergencyFund: number;
  goals: Array<{
    type: string;
    name: string;
    targetAmount: number;
    currentAmount: number;
  }>;
}

export interface FinanceSummary {
  // Core metrics
  surplus: number;
  savingsRate: number; // 0–100
  debtToIncomeRatio: number; // 0–100+
  emergencyFundMonths: number;

  // Health score (0–100)
  healthScore: number;
  healthBand: "critical" | "poor" | "fair" | "good" | "excellent";

  // Goals
  goalProgress: Array<{
    name: string;
    type: string;
    progressPercent: number;
    remaining: number;
  }>;

  // Breakdown
  expenseRatio: number; // 0–100
  savingsRatio: number; // 0–100 (of income)
}

/**
 * Compute a complete finance summary from raw financial inputs.
 * All computation is deterministic — same inputs always produce the same outputs.
 */
export function computeFinanceSummary(input: FinanceInput): FinanceSummary {
  const { monthlyIncome, monthlyExpenses, totalLoans, monthlySavings, emergencyFund, goals } =
    input;

  // Handle zero-income edge case
  if (monthlyIncome <= 0) {
    return {
      surplus: -monthlyExpenses,
      savingsRate: 0,
      debtToIncomeRatio: totalLoans > 0 ? 100 : 0,
      emergencyFundMonths: monthlyExpenses > 0 ? emergencyFund / monthlyExpenses : 0,
      healthScore: 0,
      healthBand: "critical",
      goalProgress: goals.map((g) => ({
        name: g.name,
        type: g.type,
        progressPercent: g.targetAmount > 0 ? Math.min(100, (g.currentAmount / g.targetAmount) * 100) : 0,
        remaining: Math.max(0, g.targetAmount - g.currentAmount),
      })),
      expenseRatio: 100,
      savingsRatio: 0,
    };
  }

  // Core calculations
  const surplus = monthlyIncome - monthlyExpenses;
  const savingsRate = (monthlySavings / monthlyIncome) * 100;
  const annualIncome = monthlyIncome * 12;
  const debtToIncomeRatio = annualIncome > 0 ? (totalLoans / annualIncome) * 100 : 0;
  const emergencyFundMonths = monthlyExpenses > 0 ? emergencyFund / monthlyExpenses : 0;

  // Expense and savings ratios
  const expenseRatio = (monthlyExpenses / monthlyIncome) * 100;
  const savingsRatio = (monthlySavings / monthlyIncome) * 100;

  // Goal progress
  const goalProgress = goals.map((g) => ({
    name: g.name,
    type: g.type,
    progressPercent: g.targetAmount > 0 ? Math.min(100, (g.currentAmount / g.targetAmount) * 100) : 0,
    remaining: Math.max(0, g.targetAmount - g.currentAmount),
  }));

  // Health score calculation (0–100)
  const healthScore = calculateHealthScore({
    savingsRate,
    debtToIncomeRatio,
    emergencyFundMonths,
    surplus,
    monthlyIncome,
  });

  const healthBand = getHealthBand(healthScore);

  return {
    surplus,
    savingsRate,
    debtToIncomeRatio,
    emergencyFundMonths,
    healthScore,
    healthBand,
    goalProgress,
    expenseRatio,
    savingsRatio,
  };
}

interface HealthScoreInputs {
  savingsRate: number;
  debtToIncomeRatio: number;
  emergencyFundMonths: number;
  surplus: number;
  monthlyIncome: number;
}

/**
 * Calculate a weighted health score from financial metrics.
 *
 * Weights:
 *  - Savings rate: 30%
 *  - Debt-to-income: 25%
 *  - Emergency fund: 25%
 *  - Surplus ratio: 20%
 */
function calculateHealthScore(inputs: HealthScoreInputs): number {
  const { savingsRate, debtToIncomeRatio, emergencyFundMonths, surplus, monthlyIncome } = inputs;

  // Savings rate score (0–100): 20%+ is excellent
  const savingsScore = Math.min(100, (savingsRate / 20) * 100);

  // Debt score (0–100): lower debt is better; >50% DTI = 0 score
  const debtScore = Math.max(0, 100 - debtToIncomeRatio * 2);

  // Emergency fund score (0–100): 6 months = perfect
  const emergencyScore = Math.min(100, (emergencyFundMonths / 6) * 100);

  // Surplus score (0–100): positive surplus is good
  const surplusRatio = monthlyIncome > 0 ? (surplus / monthlyIncome) * 100 : 0;
  const surplusScore = Math.max(0, Math.min(100, surplusRatio * 2.5));

  const weightedScore =
    savingsScore * 0.3 + debtScore * 0.25 + emergencyScore * 0.25 + surplusScore * 0.2;

  return Math.round(Math.max(0, Math.min(100, weightedScore)));
}

/**
 * Map a health score (0–100) to a named band.
 */
function getHealthBand(score: number): FinanceSummary["healthBand"] {
  if (score >= 80) return "excellent";
  if (score >= 60) return "good";
  if (score >= 40) return "fair";
  if (score >= 20) return "poor";
  return "critical";
}
