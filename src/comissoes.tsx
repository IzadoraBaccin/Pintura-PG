import { Coins } from 'lucide-react';
import type { Role } from './app-types';
import Head from './components/Head';
import Metric from './components/Metric';
export default function Commissions({ role }: {
    role: Role;
}) {
    return <><Head eyebrow="Remuneração" title={role === 'ADMINISTRADOR' ? 'Comissões' : 'Minha comissão'} action={role === 'ADMINISTRADOR' ? <button className="primary" disabled><Coins />Fechar comissão</button> : undefined}/>
    <div className="metric-grid">
    <Metric label="Comissão prevista" value="R$ 0,00" trend="Sobre vendas do mês"/>
    <Metric label="Comissão liberada" value="R$ 0,00" trend="Após recebimento do cliente" tone="positive"/><Metric label="Saldo pendente" value="R$ 0,00" trend="Aguardando pagamento"/>
    </div><section className="panel table-panel">
        <div className="section-head"><div>
        <span className="section-label">DETALHAMENTO</span>
        <h2>Comissão por venda</h2>
    </div>
    <button>Este m?s ▾</button>
    </div><table>
        <thead>
            <tr><th>Venda / Obra</th>
            <th>Recebido</th><th>Base</th>
            <th>Previsto</th>
            <th>Liberado</th>
            </tr>
        </thead>
    <tbody><tr><td colSpan={5}>Nenhuma comissão registrada.</td></tr></tbody></table></section></>;
}
