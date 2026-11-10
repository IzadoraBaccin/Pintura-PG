export interface ProjectFinance {
 valueInformed: boolean;
 totalValue: number | null;
 totalCosts: number;
 otherCosts: number;
 grossProfit: number | null;
 contourFee: number | null;
 installmentValue: number | null;
 lastInstallmentValue: number | null;
}
export function calculateProjectFinance(project: { value: number | string | null; valueInformed?: boolean; material: number | string; labor: number | string; additionalCosts?: {value: number | string}[]; installments: number }): ProjectFinance;

export function calculateProjectCommission(grossProfit: number | null, commission: 'captada' | 'repassada'): number;
