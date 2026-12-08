import FinancialChart from './components/FinancialChart';
import { FinancialBreakdown, FinancialOverview, FinancialStatus } from './components/FinancialOverview';
import Head from './components/Head';
import { useFinancial } from './services/financial';

export default function Finance({ preview }: { preview: boolean }) {
 const result = useFinancial('summary', preview);
 return <>
  <Head eyebrow="Financeiro" title="Visão financeira" />
  {result.status === 'ready' ? <>
   <FinancialOverview totals={result.data} />
   <section className="dashboard-grid" aria-label="Detalhamento financeiro">
    <article className="panel">
     <h2>Despesas das obras</h2>
     <FinancialBreakdown totals={result.data} />
     <p>Obras sem vendedor: {result.data.unassignedCount}</p>
    </article>
    <article className="panel">
     <h2>Recebimentos</h2>
     <p>Recebido, vencido e a receber ainda não são apurados.</p>
    </article>
   </section>
   {result.data.projectCount > 0 && <FinancialChart expenses={result.data.expenses} indicators={[
    { label: 'Materiais', value: result.data.material, color: '#ff9800' },
    { label: 'Mão de obra', value: result.data.labor, color: '#c026d3' },
    { label: 'Custos adicionais', value: result.data.additionalCosts, color: '#16b52a' },
    { label: 'Taxa Contour', value: result.data.contourFee, color: '#5273bb' },
   ]} />}
  </> : <FinancialStatus status={result.status} message={result.status === 'error' ? result.message : undefined} />}
 </>;
}
