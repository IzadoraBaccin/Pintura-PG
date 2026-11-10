export default function Metric({ label, value, trend, tone = '' }: {
    label: string;
    value: string;
    trend?: string;
    tone?: string;
}) { return <article className={'metric ' + tone}><span>{label}</span><strong>{value}</strong>{trend && <small>{trend}</small>}</article>; }
