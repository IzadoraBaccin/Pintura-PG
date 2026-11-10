import { Flag } from 'lucide-react';
import money from '../utils/money';

export default function MonthlyGoal({ achieved, target }: { achieved: number; target: number }) {
    const percent = target > 0 ? Math.min(100, Math.max(0, achieved / target * 100)) : 0;
    const remaining = Math.max(0, target - achieved);
    const month = new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    const label = (value: number) => `${value.toFixed(1).replace('.', ',')}%`;
    return <article className="panel monthly-goal">
        <header><Flag /><div><h2>Meta do Mês</h2><small>{month}</small></div></header>
        <div className="monthly-goal-body">
            <svg viewBox="0 0 120 120" role="img" aria-label={`Meta atingida: ${label(percent)}. Faltam ${money.format(remaining)}.`}>
                <circle cx="60" cy="60" r="44" fill="none" stroke="#aaa6a6" strokeWidth="26" />
                <circle cx="60" cy="60" r="44" fill="none" stroke="#f56800" strokeWidth="26" pathLength="100" strokeDasharray={`${percent} 100`} transform="rotate(-90 60 60)" />
                {[percent, 100 - percent].map((value, index) => {
                    if (value === 0) return null;
                    const angle = ((index === 0 ? percent / 2 : percent + value / 2) / 100) * Math.PI * 2 - Math.PI / 2;
                    return <text key={index} x={60 + 44 * Math.cos(angle)} y={60 + 44 * Math.sin(angle)}>{label(value)}</text>;
                })}
            </svg>
            <div className="monthly-goal-values">
                <div><span>Meta: <b>{money.format(target)}</b></span><div className="monthly-goal-bar"><i style={{ width: '100%' }}/></div></div>
                <div><span>Alcançado:<br/><b>{money.format(achieved)}</b></span><div className="monthly-goal-bar"><i style={{ width: `${percent}%` }}/></div></div>
                <div className="monthly-goal-remaining"><span>Para bater a meta:</span><strong>{money.format(remaining)}</strong></div>
            </div>
        </div>
    </article>;
}
