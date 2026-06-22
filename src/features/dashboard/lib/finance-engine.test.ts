import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeFinanceSummary, type FinanceInput } from "./finance-engine";

const healthyProfile: FinanceInput = {
  monthlyIncome: 80000,
  monthlyExpenses: 45000,
  totalLoans: 0,
  monthlySavings: 20000,
  emergencyFund: 300000,
  goals: [
    { type: "emergency_fund", name: "Emergency Fund", targetAmount: 500000, currentAmount: 300000 },
    { type: "investment", name: "Mutual Funds", targetAmount: 1000000, currentAmount: 200000 },
  ],
};

const criticalProfile: FinanceInput = {
  monthlyIncome: 30000,
  monthlyExpenses: 28000,
  totalLoans: 500000,
  monthlySavings: 1000,
  emergencyFund: 10000,
  goals: [
    { type: "debt_payoff", name: "Pay Off Loan", targetAmount: 500000, currentAmount: 50000 },
  ],
};

const zeroIncomeProfile: FinanceInput = {
  monthlyIncome: 0,
  monthlyExpenses: 15000,
  totalLoans: 100000,
  monthlySavings: 0,
  emergencyFund: 50000,
  goals: [
    { type: "emergency_fund", name: "Build Savings", targetAmount: 200000, currentAmount: 50000 },
  ],
};

describe("computeFinanceSummary — healthy profile", () => {
  const result = computeFinanceSummary(healthyProfile);

  it("computes correct surplus", () => {
    assert.equal(result.surplus, 35000); // 80000 - 45000
  });

  it("computes correct savings rate", () => {
    assert.equal(result.savingsRate, 25); // 20000 / 80000 * 100
  });

  it("computes correct debt-to-income ratio", () => {
    assert.equal(result.debtToIncomeRatio, 0); // no loans
  });

  it("computes correct emergency fund months", () => {
    const expected = 300000 / 45000;
    assert.ok(Math.abs(result.emergencyFundMonths - expected) < 0.01);
  });

  it("assigns good or excellent health band", () => {
    assert.ok(
      result.healthBand === "good" || result.healthBand === "excellent",
      `Expected good/excellent, got ${result.healthBand}`
    );
  });

  it("health score is above 60", () => {
    assert.ok(result.healthScore >= 60);
  });

  it("computes goal progress correctly", () => {
    assert.equal(result.goalProgress.length, 2);
    assert.equal(result.goalProgress[0]!.progressPercent, 60); // 300000/500000
    assert.equal(result.goalProgress[0]!.remaining, 200000);
    assert.equal(result.goalProgress[1]!.progressPercent, 20); // 200000/1000000
    assert.equal(result.goalProgress[1]!.remaining, 800000);
  });

  it("computes expense ratio", () => {
    assert.ok(Math.abs(result.expenseRatio - 56.25) < 0.01); // 45000/80000*100
  });

  it("computes savings ratio", () => {
    assert.equal(result.savingsRatio, 25); // 20000/80000*100
  });
});

describe("computeFinanceSummary — critical profile", () => {
  const result = computeFinanceSummary(criticalProfile);

  it("computes correct surplus", () => {
    assert.equal(result.surplus, 2000); // 30000 - 28000
  });

  it("computes low savings rate", () => {
    const expected = (1000 / 30000) * 100;
    assert.ok(Math.abs(result.savingsRate - expected) < 0.01);
  });

  it("computes high debt-to-income ratio", () => {
    const annualIncome = 30000 * 12;
    const expected = (500000 / annualIncome) * 100;
    assert.ok(Math.abs(result.debtToIncomeRatio - expected) < 0.01);
  });

  it("computes low emergency fund months", () => {
    const expected = 10000 / 28000;
    assert.ok(Math.abs(result.emergencyFundMonths - expected) < 0.01);
  });

  it("assigns poor or critical health band", () => {
    assert.ok(
      result.healthBand === "poor" || result.healthBand === "critical",
      `Expected poor/critical, got ${result.healthBand}`
    );
  });

  it("health score is below 40", () => {
    assert.ok(result.healthScore < 40);
  });
});

describe("computeFinanceSummary — zero income", () => {
  const result = computeFinanceSummary(zeroIncomeProfile);

  it("returns negative surplus", () => {
    assert.equal(result.surplus, -15000);
  });

  it("returns 0 savings rate", () => {
    assert.equal(result.savingsRate, 0);
  });

  it("returns 100 debt-to-income when debt exists", () => {
    assert.equal(result.debtToIncomeRatio, 100);
  });

  it("still computes emergency fund months", () => {
    const expected = 50000 / 15000;
    assert.ok(Math.abs(result.emergencyFundMonths - expected) < 0.01);
  });

  it("assigns critical health band", () => {
    assert.equal(result.healthBand, "critical");
  });

  it("health score is 0", () => {
    assert.equal(result.healthScore, 0);
  });

  it("computes goal progress", () => {
    assert.equal(result.goalProgress[0]!.progressPercent, 25); // 50000/200000
    assert.equal(result.goalProgress[0]!.remaining, 150000);
  });

  it("expense ratio is 100", () => {
    assert.equal(result.expenseRatio, 100);
  });

  it("savings ratio is 0", () => {
    assert.equal(result.savingsRatio, 0);
  });

  it("caps goal progress at 100% even in zero-income path", () => {
    const overachievedZeroIncome: FinanceInput = {
      monthlyIncome: 0,
      monthlyExpenses: 10000,
      totalLoans: 0,
      monthlySavings: 0,
      emergencyFund: 0,
      goals: [
        { type: "savings", name: "Overachieved", targetAmount: 50000, currentAmount: 80000 },
      ],
    };
    const r = computeFinanceSummary(overachievedZeroIncome);
    assert.equal(r.goalProgress[0]!.progressPercent, 100);
    assert.equal(r.goalProgress[0]!.remaining, 0);
  });
});

describe("computeFinanceSummary — determinism", () => {
  it("produces identical output for identical input", () => {
    const result1 = computeFinanceSummary(healthyProfile);
    const result2 = computeFinanceSummary(healthyProfile);
    assert.deepEqual(result1, result2);
  });

  it("produces identical output across multiple calls", () => {
    const results = Array.from({ length: 10 }, () => computeFinanceSummary(criticalProfile));
    for (let i = 1; i < results.length; i++) {
      assert.deepEqual(results[i], results[0]);
    }
  });
});

describe("computeFinanceSummary — health band thresholds", () => {
  it("excellent band for high score profile", () => {
    const input: FinanceInput = {
      monthlyIncome: 100000,
      monthlyExpenses: 40000,
      totalLoans: 0,
      monthlySavings: 30000,
      emergencyFund: 600000, // 15 months
      goals: [],
    };
    const result = computeFinanceSummary(input);
    assert.equal(result.healthBand, "excellent");
    assert.ok(result.healthScore >= 80);
  });

  it("critical band for extremely poor finances", () => {
    const input: FinanceInput = {
      monthlyIncome: 10000,
      monthlyExpenses: 9500,
      totalLoans: 1000000,
      monthlySavings: 0,
      emergencyFund: 0,
      goals: [],
    };
    const result = computeFinanceSummary(input);
    assert.equal(result.healthBand, "critical");
    assert.ok(result.healthScore < 20);
  });
});

describe("computeFinanceSummary — edge cases", () => {
  it("handles empty goals array", () => {
    const input: FinanceInput = {
      ...healthyProfile,
      goals: [],
    };
    const result = computeFinanceSummary(input);
    assert.equal(result.goalProgress.length, 0);
  });

  it("caps goal progress at 100%", () => {
    const input: FinanceInput = {
      ...healthyProfile,
      goals: [
        { type: "savings", name: "Overachieved", targetAmount: 100000, currentAmount: 150000 },
      ],
    };
    const result = computeFinanceSummary(input);
    assert.equal(result.goalProgress[0]!.progressPercent, 100);
    assert.equal(result.goalProgress[0]!.remaining, 0);
  });

  it("handles zero target amount goal", () => {
    const input: FinanceInput = {
      ...healthyProfile,
      goals: [{ type: "other", name: "Zero Target", targetAmount: 0, currentAmount: 5000 }],
    };
    const result = computeFinanceSummary(input);
    assert.equal(result.goalProgress[0]!.progressPercent, 0);
  });

  it("handles zero expenses with emergency fund", () => {
    const input: FinanceInput = {
      monthlyIncome: 50000,
      monthlyExpenses: 0,
      totalLoans: 0,
      monthlySavings: 50000,
      emergencyFund: 100000,
      goals: [],
    };
    const result = computeFinanceSummary(input);
    assert.equal(result.emergencyFundMonths, 0); // 0 expenses = infinite months, but we use 0/0
    assert.equal(result.surplus, 50000);
  });
});
