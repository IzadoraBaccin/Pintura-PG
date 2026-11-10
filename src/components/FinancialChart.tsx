import money from '../utils/money';
import type { FinancialIndicator } from '../data/financial-indicators';

export default function FinancialChart({ indicators }: { indicators: FinancialIndicator[] }) {
    const total = indicators.reduce((sum, item) => sum + item.value, 0);
    const fractionOf = (value: number) => total > 0 ? value / total : 0;
    const radius = 70;
    const circumference = 2 * Math.PI * radius;
    let accumulated = 0;

    return (
        <section className="panel financial-chart" aria-labelledby="financial-chart-title">
            <span className="section-label">RESUMO FINANCEIRO</span>
            <h2 id="financial-chart-title">Resumo dos indicadores</h2>
            <p className="financial-chart-description">A receber, vencido, recebido e custos. Percentuais sobre a soma dos quatro indicadores.</p>
            <svg className="financial-donut" viewBox="0 0 220 220" role="img" aria-labelledby="financial-donut-title financial-donut-description">
                <title id="financial-donut-title">Resumo financeiro do período</title>
                <desc id="financial-donut-description">
                    {indicators.map(item => `${item.label}: ${money.format(item.value)}, ${(fractionOf(item.value) * 100).toFixed(1).replace('.', ',')}%.`).join(' ')}
                </desc>
                {indicators.filter(item => item.value > 0).map(item => {
                    const fraction = fractionOf(item.value);
                    const start = accumulated;
                    accumulated += fraction;
                    const angle = (start + fraction / 2) * 2 * Math.PI - Math.PI / 2;
                    return (
                        <g key={item.label}>
                            <circle cx="110" cy="110" r={radius} fill="none" stroke={item.color} strokeWidth="38"
                                strokeDasharray={`${fraction * circumference} ${circumference}`}
                                strokeDashoffset={-start * circumference} transform="rotate(-90 110 110)" />
                            <text x={110 + radius * Math.cos(angle)} y={110 + radius * Math.sin(angle)} className="financial-donut-percentage">
                                {(fraction * 100).toFixed(1).replace('.', ',')}%
                            </text>
                        </g>
                    );
                })}
                <text x="110" y="104" className="financial-donut-caption">Soma dos indicadores</text>
                <text x="110" y="122" className="financial-donut-total">{money.format(total)}</text>
            </svg>
            <ul className="financial-chart-legend">
                {indicators.map(item => (
                    <li key={item.label}>
                        <span className="financial-chart-color" style={{ backgroundColor: item.color }} aria-hidden="true" />
                        <span>{item.label}</span>
                        <strong>{money.format(item.value)}</strong>
                    </li>
                ))}
            </ul>
        </section>
    );
}

