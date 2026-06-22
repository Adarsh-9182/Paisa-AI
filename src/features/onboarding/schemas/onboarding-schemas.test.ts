import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  personalInfoSchema,
  financialInfoSchema,
  goalSchema,
  riskProfileSchema,
  onboardingSchema,
} from "./index";

describe("personalInfoSchema", () => {
  it("accepts valid personal info", () => {
    const result = personalInfoSchema.safeParse({
      age: 25,
      city: "Mumbai",
      occupation: "employed",
    });
    assert.equal(result.success, true);
  });

  it("rejects age below 16", () => {
    const result = personalInfoSchema.safeParse({
      age: 15,
      city: "Delhi",
      occupation: "student",
    });
    assert.equal(result.success, false);
  });

  it("rejects age above 100", () => {
    const result = personalInfoSchema.safeParse({
      age: 101,
      city: "Delhi",
      occupation: "student",
    });
    assert.equal(result.success, false);
  });

  it("rejects non-integer age", () => {
    const result = personalInfoSchema.safeParse({
      age: 25.5,
      city: "Delhi",
      occupation: "student",
    });
    assert.equal(result.success, false);
  });

  it("rejects short city name", () => {
    const result = personalInfoSchema.safeParse({
      age: 20,
      city: "A",
      occupation: "student",
    });
    assert.equal(result.success, false);
  });

  it("rejects invalid occupation", () => {
    const result = personalInfoSchema.safeParse({
      age: 20,
      city: "Mumbai",
      occupation: "invalid_value",
    });
    assert.equal(result.success, false);
  });

  it("accepts all valid occupations", () => {
    const occupations = ["student", "employed", "self_employed", "freelancer", "unemployed"];
    for (const occupation of occupations) {
      const result = personalInfoSchema.safeParse({ age: 25, city: "Mumbai", occupation });
      assert.equal(result.success, true, `Failed for occupation: ${occupation}`);
    }
  });
});

describe("financialInfoSchema", () => {
  it("accepts valid financial info", () => {
    const result = financialInfoSchema.safeParse({
      monthlyIncome: 50000,
      monthlyExpenses: 30000,
      totalLoans: 100000,
      monthlySavings: 10000,
      emergencyFund: 200000,
    });
    assert.equal(result.success, true);
  });

  it("accepts zero values", () => {
    const result = financialInfoSchema.safeParse({
      monthlyIncome: 0,
      monthlyExpenses: 0,
      totalLoans: 0,
      monthlySavings: 0,
      emergencyFund: 0,
    });
    assert.equal(result.success, true);
  });

  it("rejects negative income", () => {
    const result = financialInfoSchema.safeParse({
      monthlyIncome: -1000,
      monthlyExpenses: 0,
      totalLoans: 0,
      monthlySavings: 0,
      emergencyFund: 0,
    });
    assert.equal(result.success, false);
  });

  it("rejects negative expenses", () => {
    const result = financialInfoSchema.safeParse({
      monthlyIncome: 50000,
      monthlyExpenses: -500,
      totalLoans: 0,
      monthlySavings: 0,
      emergencyFund: 0,
    });
    assert.equal(result.success, false);
  });

  it("rejects negative loans", () => {
    const result = financialInfoSchema.safeParse({
      monthlyIncome: 50000,
      monthlyExpenses: 30000,
      totalLoans: -100,
      monthlySavings: 0,
      emergencyFund: 0,
    });
    assert.equal(result.success, false);
  });
});

describe("goalSchema", () => {
  it("accepts valid goal", () => {
    const result = goalSchema.safeParse({
      type: "emergency_fund",
      name: "Build Emergency Fund",
      targetAmount: 500000,
      currentAmount: 100000,
    });
    assert.equal(result.success, true);
  });

  it("rejects empty name", () => {
    const result = goalSchema.safeParse({
      type: "investment",
      name: "",
      targetAmount: 100000,
      currentAmount: 0,
    });
    assert.equal(result.success, false);
  });

  it("rejects non-positive target amount", () => {
    const result = goalSchema.safeParse({
      type: "investment",
      name: "Test",
      targetAmount: 0,
      currentAmount: 0,
    });
    assert.equal(result.success, false);
  });

  it("rejects negative current amount", () => {
    const result = goalSchema.safeParse({
      type: "investment",
      name: "Test",
      targetAmount: 100000,
      currentAmount: -5000,
    });
    assert.equal(result.success, false);
  });

  it("accepts all valid goal types", () => {
    const types = ["emergency_fund", "debt_payoff", "investment", "vacation", "education", "other"];
    for (const type of types) {
      const result = goalSchema.safeParse({
        type,
        name: "Goal",
        targetAmount: 100000,
        currentAmount: 0,
      });
      assert.equal(result.success, true, `Failed for type: ${type}`);
    }
  });

  it("accepts optional deadline", () => {
    const result = goalSchema.safeParse({
      type: "vacation",
      name: "Trip",
      targetAmount: 200000,
      currentAmount: 50000,
      deadline: "2025-12-31",
    });
    assert.equal(result.success, true);
  });
});

describe("riskProfileSchema", () => {
  it("accepts valid risk profile", () => {
    const result = riskProfileSchema.safeParse({
      riskTolerance: "moderate",
      investmentExperience: "beginner",
      financialGoalTimeline: "medium_term",
    });
    assert.equal(result.success, true);
  });

  it("rejects invalid risk tolerance", () => {
    const result = riskProfileSchema.safeParse({
      riskTolerance: "extreme",
      investmentExperience: "beginner",
      financialGoalTimeline: "short_term",
    });
    assert.equal(result.success, false);
  });

  it("accepts all valid risk tolerances", () => {
    for (const rt of ["conservative", "moderate", "aggressive"]) {
      const result = riskProfileSchema.safeParse({
        riskTolerance: rt,
        investmentExperience: "none",
        financialGoalTimeline: "short_term",
      });
      assert.equal(result.success, true);
    }
  });

  it("accepts all valid investment experiences", () => {
    for (const ie of ["none", "beginner", "intermediate", "advanced"]) {
      const result = riskProfileSchema.safeParse({
        riskTolerance: "moderate",
        investmentExperience: ie,
        financialGoalTimeline: "long_term",
      });
      assert.equal(result.success, true);
    }
  });
});

describe("onboardingSchema (full)", () => {
  const validOnboarding = {
    personal: { age: 22, city: "Bangalore", occupation: "student" },
    financial: {
      monthlyIncome: 25000,
      monthlyExpenses: 15000,
      totalLoans: 0,
      monthlySavings: 5000,
      emergencyFund: 30000,
    },
    goals: [
      {
        type: "emergency_fund" as const,
        name: "Build savings",
        targetAmount: 100000,
        currentAmount: 30000,
      },
    ],
    riskProfile: {
      riskTolerance: "moderate" as const,
      investmentExperience: "beginner" as const,
      financialGoalTimeline: "medium_term" as const,
    },
  };

  it("accepts complete valid onboarding data", () => {
    const result = onboardingSchema.safeParse(validOnboarding);
    assert.equal(result.success, true);
  });

  it("rejects empty goals array", () => {
    const result = onboardingSchema.safeParse({
      ...validOnboarding,
      goals: [],
    });
    assert.equal(result.success, false);
  });

  it("rejects missing personal info", () => {
    const { personal, ...rest } = validOnboarding;
    const result = onboardingSchema.safeParse(rest);
    assert.equal(result.success, false);
  });

  it("rejects missing financial info", () => {
    const { financial, ...rest } = validOnboarding;
    const result = onboardingSchema.safeParse(rest);
    assert.equal(result.success, false);
  });

  it("accepts multiple goals of different types", () => {
    const result = onboardingSchema.safeParse({
      ...validOnboarding,
      goals: [
        ...validOnboarding.goals,
        { type: "investment", name: "Stocks", targetAmount: 500000, currentAmount: 10000 },
      ],
    });
    assert.equal(result.success, true);
  });

  it("rejects duplicate goal types", () => {
    const result = onboardingSchema.safeParse({
      ...validOnboarding,
      goals: [
        { type: "emergency_fund", name: "Fund A", targetAmount: 100000, currentAmount: 0 },
        { type: "emergency_fund", name: "Fund B", targetAmount: 200000, currentAmount: 0 },
      ],
    });
    assert.equal(result.success, false);
  });

  it("allows different types even with many goals", () => {
    const result = onboardingSchema.safeParse({
      ...validOnboarding,
      goals: [
        { type: "emergency_fund", name: "EF", targetAmount: 100000, currentAmount: 0 },
        { type: "debt_payoff", name: "Debt", targetAmount: 200000, currentAmount: 0 },
        { type: "investment", name: "Invest", targetAmount: 500000, currentAmount: 0 },
        { type: "vacation", name: "Trip", targetAmount: 50000, currentAmount: 0 },
      ],
    });
    assert.equal(result.success, true);
  });
});
