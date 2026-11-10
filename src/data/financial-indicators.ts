export type FinancialIndicator = {
    label: string;
    value: number;
    color: string;
    trend: string;
    tone?: string;
};

export const financialIndicators: FinancialIndicator[] = [
    { label: 'A receber', value: 0, color: '#ff9800', trend: 'Nenhuma parcela registrada' },
    { label: 'Vencido', value: 0, color: '#ef4444', trend: 'Nenhum atraso registrado', tone: 'negative' },
    { label: 'Recebido', value: 0, color: '#16b52a', trend: 'Recebimentos no período' },
    { label: 'Custos', value: 0, color: '#c026d3', trend: 'Material, equipe e outros' },
];

