// Toda operação monetária usa centavos inteiros; a sobra fica na última parcela.
const cents = value => {
 const [whole, fraction = ''] = String(value ?? 0).split('.');
 return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
};
export const CONTOUR_RATE = 4;

export function calculateProjectFinanceCents(project) {
 const material = cents(project.material), labor = cents(project.labor);
 const additional = (project.additionalCosts ?? []).reduce((sum, cost) => sum + cents(cost.value), 0n);
 const costs = material + labor + additional;
 const informed = project.valueInformed !== false && project.value != null;
 const value = informed ? cents(project.value) : 0n;
 const validCount = Number.isSafeInteger(Number(project.installments)) && Number(project.installments) > 0;
 const count = validCount ? BigInt(project.installments) : null;
 const installment = count === null ? null : value / count;
 const last = count === null ? null : installment + value % count;
 const contourFee = informed ? (value * BigInt(CONTOUR_RATE) + 50n) / 100n : null;
 const expenses = contourFee === null ? null : costs + contourFee;
 return {
  valueInformed: informed,
  totalValue: informed ? value : null,
  material: material,
  labor: labor,
  totalCosts: costs,
  totalExpenses: expenses,
  otherCosts: additional,
  grossProfit: expenses === null ? null : value - expenses,
  contourFee: contourFee,
  installmentValue: informed && installment !== null ? installment : null,
  lastInstallmentValue: informed && last !== null ? last : null,
 };
}

export function calculateProjectFinance(project) {
 return Object.fromEntries(Object.entries(calculateProjectFinanceCents(project)).map(([key, value]) =>
  [key, typeof value === 'bigint' ? Number(value) / 100 : value],
 ));
}

export function calculateProjectCommission(grossProfit, commission) {
 const rate = commission === 'captada' ? 35 : 10;
 return Math.round(Math.round((grossProfit ?? 0) * 100) * rate / 100) / 100;
}
