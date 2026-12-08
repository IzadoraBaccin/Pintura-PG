import { ChartNoAxesColumnIncreasing, FileText, HardHat, ReceiptText } from 'lucide-react';
import type { FinancialTotals } from '../services/financial';
import { formatFinancialAmount } from '../utils/money';
import Metric from './Metric';

export function FinancialStatus({ status, message }: {
 status: 'loading' | 'preview' | 'error';
 message?: string;
}) {
 if (status === 'error') return <p role="alert">{message}</p>;
 return <p role="status">{status === 'preview' ? 'Entre para consultar os indicadores financeiros.' : 'Carregando indicadores financeiros…'}</p>;
}

export function FinancialOverview({ totals, ongoingProjects }: {
 totals: FinancialTotals;
 ongoingProjects?: number | '—';
}) {
 return <>
  <div className="metric-grid financial-overview">
   <Metric icon={FileText} label="Faturamento" value={formatFinancialAmount(totals.gross)} />
   <Metric icon={ReceiptText} label="Despesas totais" value={totals.projectCount ? formatFinancialAmount(totals.expenses) : 'Não disponível'} />
   <Metric icon={ChartNoAxesColumnIncreasing} label="Lucro" value={formatFinancialAmount(totals.profit)} tone={totals.profit?.startsWith('-') ? 'negative' : undefined} />
   {ongoingProjects !== undefined && <Metric icon={HardHat} label="Obras em andamento" value={String(ongoingProjects)} />}
  </div>
  {!totals.projectCount && <p>Nenhuma obra neste resumo.</p>}
  {totals.missingGrossCount > 0 && <p>Obras sem bruto informado: {totals.missingGrossCount}. As despesas incluem os custos conhecidos dessas obras. O lucro considera as obras com bruto informado.</p>}
 </>;
}

export function FinancialBreakdown({ totals }: { totals: FinancialTotals }) {
 return <dl className="dre">
  <div><dt>Materiais</dt><dd>{formatFinancialAmount(totals.material)}</dd></div>
  <div><dt>Mão de obra</dt><dd>{formatFinancialAmount(totals.labor)}</dd></div>
  <div><dt>Custos adicionais</dt><dd>{formatFinancialAmount(totals.additionalCosts)}</dd></div>
  <div><dt>Custos operacionais</dt><dd>{formatFinancialAmount(totals.operatingCosts)}</dd></div>
  <div><dt>Taxa Contour</dt><dd>{formatFinancialAmount(totals.contourFee)}</dd></div>
  <div><dt>Obras com prejuízo</dt><dd>{totals.lossCount}</dd></div>
 </dl>;
}
