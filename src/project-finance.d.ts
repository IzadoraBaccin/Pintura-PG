export interface ProjectFinance {
 valueInformed: boolean;
 totalValue: number | null;
 material: number;
 labor: number;
 totalCosts: number;
 totalExpenses: number | null;
 otherCosts: number;
 grossProfit: number | null;
 contourFee: number | null;
 installmentValue: number | null;
 lastInstallmentValue: number | null;
}
export const CONTOUR_RATE: number;
type ProjectFinanceInput = { value: number | string | null; valueInformed?: boolean; material: number | string; labor: number | string; additionalCosts?: {value: number | string}[]; installments: number };
type ProjectFinanceCents = {
 [Key in keyof ProjectFinance]: ProjectFinance[Key] extends boolean
  ? boolean
  : null extends ProjectFinance[Key] ? bigint | null : bigint;
};
export function calculateProjectFinanceCents(project: ProjectFinanceInput): ProjectFinanceCents;
export function calculateProjectFinance(project: ProjectFinanceInput): ProjectFinance;

export function calculateProjectCommission(grossProfit: number | null, commission: 'captada' | 'repassada'): number;
