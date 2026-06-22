import { z } from "zod";

export const personalInfoSchema = z.object({
  age: z.number().int().min(16, "Must be at least 16").max(100),
  city: z.string().min(2, "City is required").max(100),
  occupation: z.enum(["student", "employed", "self_employed", "freelancer", "unemployed"]),
});

export type PersonalInfoInput = z.infer<typeof personalInfoSchema>;

export const financialInfoSchema = z.object({
  monthlyIncome: z.number().min(0, "Income cannot be negative"),
  monthlyExpenses: z.number().min(0, "Expenses cannot be negative"),
  totalLoans: z.number().min(0, "Loans cannot be negative"),
  monthlySavings: z.number().min(0, "Savings cannot be negative"),
  emergencyFund: z.number().min(0, "Emergency fund cannot be negative"),
});

export type FinancialInfoInput = z.infer<typeof financialInfoSchema>;

export const goalSchema = z.object({
  type: z.enum(["emergency_fund", "debt_payoff", "investment", "vacation", "education", "other"]),
  name: z.string().min(1, "Goal name is required").max(200),
  targetAmount: z.number().positive("Target amount must be positive"),
  currentAmount: z.number().min(0, "Current amount cannot be negative"),
  deadline: z.string().optional(),
});

export type GoalInput = z.infer<typeof goalSchema>;

export const riskProfileSchema = z.object({
  riskTolerance: z.enum(["conservative", "moderate", "aggressive"]),
  investmentExperience: z.enum(["none", "beginner", "intermediate", "advanced"]),
  financialGoalTimeline: z.enum(["short_term", "medium_term", "long_term"]),
});

export type RiskProfileInput = z.infer<typeof riskProfileSchema>;

export const onboardingSchema = z.object({
  personal: personalInfoSchema,
  financial: financialInfoSchema,
  goals: z
    .array(goalSchema)
    .min(1, "At least one goal is required")
    .refine(
      (goals) => {
        const types = goals.map((g) => g.type);
        return new Set(types).size === types.length;
      },
      { message: "Each goal type can only be used once" }
    ),
  riskProfile: riskProfileSchema,
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;
