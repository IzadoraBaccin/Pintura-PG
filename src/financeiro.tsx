import FinancialChart from './components/FinancialChart';
import { financialIndicators } from './data/financial-indicators';
import Head from './components/Head';
import Metric from './components/Metric';
import money from './utils/money';

const incomeBreakdown = [
    { label: 'Materiais e mão de obra', value: 0, color: '#ff9800' },
    { label: 'Despesas e comissões', value: 0, color: '#c026d3' },
    { label: 'Resultado operacional', value: 0, color: '#16b52a' },
];
const totalRevenue = incomeBreakdown.reduce((total, item) => total + item.value, 0);

export default function Finance() {
    return <><Head eyebrow="Financeiro" title="Visão financeira" action={<button className="period">Este mês ▾</button>}/>
    <div className="metric-grid">
        {financialIndicators.map(item => (
            <Metric key={item.label} label={item.label} value={money.format(item.value)}
                trend={item.label === 'Recebido' ? `${((totalRevenue > 0 ? item.value / totalRevenue * 100 : 0)).toFixed(1).replace('.', ',')}% do faturado` : item.trend}
                tone={item.tone}/>
        ))}
    </div>
    <FinancialChart indicators={financialIndicators} />
    <section className="dashboard-grid">
        <article className="panel">
        <span className="section-label">CONTAS A RECEBER</span>
        <h2>Próximos vencimentos</h2>
        <p>Nenhum recebimento registrado.</p></article><article className="panel">
        <span className="section-label">DRE SIMPLIFICADA</span>
        <h2>Resultado da PG Pinturas</h2>
        <dl className="dre">
        <div><dt>Receita líquida</dt><dd>{money.format(totalRevenue)}</dd></div>
        {incomeBreakdown.map((item, index) => (
            <div key={item.label} className={index === incomeBreakdown.length - 1 ? 'total' : undefined}>
                <dt>{index < incomeBreakdown.length - 1 ? '(-) ' : ''}{item.label}</dt>
                <dd>{money.format(item.value)}</dd>
            </div>
        ))}
        </dl>
        </article>
    </section></>;
}
