import type { LucideIcon } from 'lucide-react';

export default function Metric({ label, value, trend, tone = '', icon: Icon }: {
    label: string;
    value: string;
    trend?: string;
    tone?: string;
    icon?: LucideIcon;
}) {
    return <article className={'metric ' + tone}>
        {Icon && <Icon className="metric-icon" aria-hidden="true"/>}
        <span>{label}</span>
        <strong>{value}</strong>
        {trend && <small>{trend}</small>}
    </article>;
}
