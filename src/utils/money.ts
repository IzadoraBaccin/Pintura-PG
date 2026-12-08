const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export default money;

export function formatFinancialAmount(amount: string | null) {
 if (amount === null) return 'Não disponível';
 const [whole, fraction] = amount.split('.');
 // Preserva os centavos de totais maiores que o limite de precisão de Number.
 const integer = whole === '-0' ? -0 : BigInt(whole);
 return money.formatToParts(integer).map(part => part.type === 'fraction' ? fraction : part.value).join('');
}
