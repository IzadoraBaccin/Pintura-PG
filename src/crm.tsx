import { useState } from 'react';
import { ChevronRight, Plus } from 'lucide-react';
import Head from './components/Head';
import money from './utils/money';
export default function CRM({ notify }: {
    notify: (t: string) => void;
}) {
    const [columns, setColumns] = useState(initialPipeline);
    const move = (from: number, item: string) => {
        if (from === columns.length - 1)
            return;
        const next = columns.map(c => ({ ...c, items: [...c.items] }));
        const found = next[from].items.find(x => x[0] === item);
        if (!found)
            return;
        next[from].items = next[from].items.filter(x => x[0] !== item);
        next[from + 1].items.push(found);
        setColumns(next);
        notify(`${item} avançou no funil`);
    };
    return <><Head eyebrow="Comercial" title="Oportunidades" action={<button className="primary" onClick={() => notify('Cadastro de oportunidades ainda não disponível.')}><Plus />Nova oportunidade</button>}/><div className="pipeline-summary"><span>Pipeline bruto <b>R$ 0,00</b></span><span>Pipeline ponderado <b>R$ 0,00</b></span></div><section className="kanban">{columns.map((col, index) => <div className="kanban-col" key={col.stage}><div><b>{col.stage}</b><span>{col.probability}%</span></div><small>{col.items.length} oportunidades</small>{col.items.map(item => <article className="opportunity" key={item[0]}><b>{item[0]}</b><strong>{money.format(item[1])}</strong><small>{item[2]} · Próxima ação hoje</small><button disabled={index === columns.length - 1} onClick={() => move(index, item[0])}>{index === columns.length - 1 ? 'Em aprovação' : 'Avançar etapa'} <ChevronRight /></button></article>)}</div>)}</section></>;
}
type PipelineItem = [
    string,
    number,
    string
];
type PipelineColumn = {
    stage: string;
    probability: number;
    items: PipelineItem[];
};
const initialPipeline: PipelineColumn[] = ['Prospecção', 'Orçamento', 'Negociação', 'Aguardando aprovação'].map(stage => ({stage, probability: 0, items: []}));
