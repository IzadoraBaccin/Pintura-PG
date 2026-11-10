// Toda operação monetária usa centavos inteiros; a sobra fica na última parcela.
const cents = value => {
 const [whole, fraction = ''] = String(value ?? 0).split('.');
 return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
};
export function calculateProjectFinance(project) {
 const material = cents(project.material), labor = cents(project.labor);
 const additional = (project.additionalCosts ?? []).reduce((sum, cost) => sum + cents(cost.value), 0n);
 const costs = material + labor + additional;
 const informed = project.valueInformed !== false && project.value != null;
 const value = informed ? cents(project.value) : 0n;
 const validCount = Number.isSafeInteger(Number(project.installments)) && Number(project.installments) > 0;
 const count = validCount ? BigInt(project.installments) : null;
 const installment = count === null ? null : value / count;
 const last = count === null ? null : installment + value % count;
 const margin = value - costs;
 const contourFee = value > 0n ? (value * 15n + 500n) / 1000n : 0n;
 return {
  valueInformed: informed,
  totalValue: informed ? Number(value) / 100 : null,
  totalCosts: Number(costs) / 100,
  otherCosts: Number(additional) / 100,
  grossProfit: informed ? Number(margin - contourFee) / 100 : null,
  contourFee: informed ? Number(contourFee) / 100 : null,
  installmentValue: informed && installment !== null ? Number(installment) / 100 : null,
  lastInstallmentValue: informed && last !== null ? Number(last) / 100 : null,
 };
}

export function calculateProjectCommission(grossProfit, commission) {
 const rate = commission === 'captada' ? 35 : 10;
 return Math.round(Math.round((grossProfit ?? 0) * 100) * rate / 100) / 100;
}
