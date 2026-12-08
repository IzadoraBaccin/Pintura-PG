import { useId, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, ChevronDown, ListFilter, Plus } from 'lucide-react';
import { emptyProject } from './project-model';
import type { ProjectRecord } from './project-model';
import { calculateProjectCommission, calculateProjectFinanceCents } from './project-finance.js';
import type { SellerFinancials } from './services/financial';
import { saveSellerMonthlyGoal, useFinancial } from './services/financial';
import MoneyInput from './components/MoneyInput';
import { FinancialStatus } from './components/FinancialOverview';
import money, { formatFinancialAmount } from './utils/money';

const updateDate = new Intl.DateTimeFormat('pt-BR', {
 timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short',
});
const percentage = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 });
const goalMonth = new Intl.DateTimeFormat('sv-SE', {
 timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit',
});
type SellerWithGoal = SellerFinancials & { monthlyGoal: string | null };

const previewSeller: SellerWithGoal = {
 id: 'preview-seller',
 name: 'Vendedor de exemplo',
 monthlyGoal: null,
 totals: {
  projectCount: 1, missingGrossCount: 0, unassignedCount: 0, lossCount: 0,
  gross: '4500.00', material: '0.00', labor: '0.00', additionalCosts: '0.00',
  operatingCosts: '0.00', contourFee: '180.00', expenses: '180.00', profit: '4320.00',
 },
};

let previewMonthlyGoal: string | null = null;
const getPreviewSeller = () => ({ ...previewSeller, monthlyGoal: previewMonthlyGoal });

function formatCents(cents: bigint) {
 const sign = cents < 0n ? '-' : '';
 const digits = (cents < 0n ? -cents : cents).toString().padStart(3, '0');
 return formatFinancialAmount(sign + digits.slice(0, -2) + '.' + digits.slice(-2));
}

function sellerPerformance(seller: SellerWithGoal, projects: ProjectRecord[], month: string) {
 let achieved = 0n;
 let commission: bigint | null = null;
 let latestUpdate = '';
 for (const project of projects) {
  if (project.updatedAt && project.updatedAt > latestUpdate) latestUpdate = project.updatedAt;
  const { grossProfit, totalValue } = calculateProjectFinanceCents(project);
  if (project.createdAt && goalMonth.format(new Date(project.createdAt)) === month) achieved += totalValue ?? 0n;
  if (grossProfit === null) continue;
  commission = (commission ?? 0n) + BigInt(Math.round(calculateProjectCommission(Number(grossProfit) / 100, project.commission) * 100));
 }
 return { seller, projects, achieved, latestUpdate, commission };
}

type Performance = ReturnType<typeof sellerPerformance>;

function GoalChart({ seller, achieved, openSellerGoal }: {
 seller: SellerWithGoal;
 achieved: bigint;
 openSellerGoal: (id: string) => void;
}) {
 const target = seller.monthlyGoal ? BigInt(seller.monthlyGoal.replace('.', '')) : 0n;
 const remaining = target > achieved ? target - achieved : 0n;
 const completion = target > 0n ? Number(achieved * 10000n / target) / 10000 : 0;
 const fill = Math.min(1, completion) * 100;
 const missing = target > 0n ? Number(remaining * 10000n / target) / 10000 : 0;

 return <section className="performance-chart">
  <header className="performance-goal-heading">
   <h4>Cumprimento da meta mensal</h4>
   <button className="performance-goal-action" type="button" onClick={() => openSellerGoal(seller.id)}>
    {target > 0n ? 'Editar meta' : 'Definir meta'}
   </button>
  </header>
  <div className="performance-ring" aria-hidden="true" style={{
   background: target > 0n ? `conic-gradient(#16a34a ${fill}%, #f0b25e ${fill}%)` : '#ece2de',
  }}>
   <strong>{target > 0n ? percentage.format(completion) : '—'}</strong>
  </div>
  <div>
   {target > 0n ? <>
    <p>Meta total <strong>{formatCents(target)}</strong></p>
    <ul className="performance-goal-legend">
     <li><i aria-hidden="true"/><span>Alcançado <b>{formatCents(achieved)}</b></span><b>{percentage.format(completion)}</b></li>
     <li><i aria-hidden="true"/><span>Falta <b>{formatCents(remaining)}</b></span><b>{percentage.format(missing)}</b></li>
    </ul>
   </> : <p>Meta ainda não definida.</p>}
  </div>

 </section>;
}

function SellerCard({ performance, openProject, openSellerGoal }: {
 performance: Performance;
 openProject: (id: string) => void;
 openSellerGoal: (id: string) => void;
}) {
 const { seller, projects, achieved, latestUpdate, commission } = performance;
 const ongoing = projects.filter(project => project.status === 'Em andamento');
 const initials = seller.name.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]).join('').toLocaleUpperCase('pt-BR');
 const profit = seller.totals.profit;
 const loss = profit?.startsWith('-');
 return <details className="performance-seller" open>
  <summary>
   <span className="performance-avatar" aria-hidden="true">{initials}</span>
   <span className="performance-seller-name">
    <strong>{seller.name}</strong>
    <small>{latestUpdate ? `Última atualização de obra em ${updateDate.format(new Date(latestUpdate))}` : 'Sem atualização de obra'}</small>
   </span>
   {profit !== null && profit !== '0.00' && <span className={loss ? 'performance-loss' : 'performance-gain'} role="img" aria-label={loss ? 'Prejuízo apurado' : 'Lucro positivo apurado'}>
    {loss ? <ArrowDown aria-hidden="true"/> : <ArrowUp aria-hidden="true"/>}
   </span>}
   <ChevronDown className="performance-chevron" aria-hidden="true"/>
  </summary>
  <div className="performance-values">
   <div><span>Lucro</span><strong>{formatFinancialAmount(profit)}</strong></div>
   <div><span>Despesas</span><strong>{seller.totals.projectCount ? formatFinancialAmount(seller.totals.expenses) : 'Não disponível'}</strong></div>
   <div><span>Comissão</span><strong>{commission === null ? 'Não disponível' : formatCents(commission)}</strong></div>
  </div>
  <section className="performance-works">
   <h4>Obras em andamento</h4>
   {ongoing.length ? <ul>{ongoing.map(project => <li key={project.id}>
    <button type="button" onClick={() => openProject(project.id)}>
     <span><strong>{project.name}</strong><small>{project.client}</small></span>
     <b>{project.value === null ? 'Valor não informado' : money.format(project.value)}</b>
    </button>
   </li>)}</ul> : <p>Nenhuma obra em andamento.</p>}
  </section>
  <GoalChart seller={seller} achieved={achieved} openSellerGoal={openSellerGoal}/>
 </details>;
}

export default function Sellers({ preview, projects, projectsLoading, projectError, openProject, openSellerGoal, onAdd }: {
 preview: boolean;
 projects: ProjectRecord[];
 projectsLoading: boolean;
 projectError: string;
 openProject: (id: string) => void;
 openSellerGoal: (id: string) => void;
 onAdd?: () => void;
}) {
 const result = useFinancial('sellers', preview);
 const demo = import.meta.env.DEV && preview;
 const [selectedSeller, setSelectedSeller] = useState('');
 const [filterOpen, setFilterOpen] = useState(false);
 const filterId = useId();
 const headingId = useId();
 const sellers = demo ? [getPreviewSeller()] : result.status === 'ready' ? result.data.sellers : [];
 const projectsBySeller = new Map<string, ProjectRecord[]>();
 for (const project of projects) {
  if (!project.sellerId) continue;
  const assigned = projectsBySeller.get(project.sellerId);
  if (assigned) assigned.push(project);
  else projectsBySeller.set(project.sellerId, [project]);
 }
 if (demo) projectsBySeller.set(previewSeller.id, [{
  ...emptyProject, id: 'preview-project', sellerId: previewSeller.id, createdAt: new Date().toISOString(),
  name: 'Obra de exemplo', value: 4500, valueInformed: true,
 }]);
 const month = goalMonth.format(new Date());
 const performance = sellers.filter(seller => !selectedSeller || seller.id === selectedSeller)
  .map(seller => sellerPerformance(
   seller,
   projectsBySeller.get(seller.id) ?? [],
   month,
  ));
 const assessed = performance.filter(item => item.commission !== null);
 const commissionTotal = assessed.reduce((sum, item) => sum + (item.commission ?? 0n), 0n);
 return <section className="seller-performance" aria-labelledby={headingId}>
  <header className="performance-heading">
   <h2 id={headingId}>{onAdd ? 'Resumo dos Vendedores' : 'Desempenho dos vendedores'}</h2>
   {onAdd && <button type="button" aria-label="Cadastrar nova obra" onClick={onAdd}><Plus aria-hidden="true"/></button>}
  </header>
  {demo && <p className="screen-note">Dados de exemplo. Altera??es feitas aqui valem apenas para esta pr?via.</p>}
  {!demo && result.status !== 'ready' ? <FinancialStatus status={result.status} message={result.status === 'error' ? result.message : undefined}/>
   : projectsLoading ? <p role="status">Carregando obras dos vendedores…</p>
   : projectError ? <p role="alert">{projectError}</p>
   : <>
    <section className="performance-panel performance-overview" aria-label="Resumo de comissões">
     <button type="button" className="performance-filter" aria-expanded={filterOpen} aria-controls={filterId} onClick={() => setFilterOpen(open => !open)}>
      <strong>{performance.length === 1 && selectedSeller ? performance[0].seller.name : 'Geral'}</strong>
      <span><ListFilter aria-hidden="true"/>Filtro</span>
     </button>
     <div id={filterId} hidden={!filterOpen}>
      <label>Vendedor <select value={selectedSeller} onChange={event => setSelectedSeller(event.currentTarget.value)}>
       <option value="">Todos os vendedores</option>
       {sellers.map(seller => <option key={seller.id} value={seller.id}>{seller.name}</option>)}
      </select></label>
     </div>
     <div className="performance-commission">
      <div><span>A pagar</span><strong>Sem registro</strong></div>
      <div><span>Pagos</span><strong>Sem registro</strong></div>
      <div><span>Total de comissão</span><strong>{assessed.length ? formatCents(commissionTotal) : 'Não disponível'}</strong>
       <small>{assessed.length} {assessed.length === 1 ? 'vendedor' : 'vendedores'}</small>
      </div>
     </div>
    </section>
    <section className="performance-panel">
     <header className="performance-individual">
      <div><small>Por vendedor</small><h3>Desempenho individual</h3></div>
      <span>{performance.length} {performance.length === 1 ? 'vendedor' : 'vendedores'}</span>
     </header>
     <div className="performance-list">
      {performance.map(item => <SellerCard key={item.seller.id} performance={item} openProject={openProject} openSellerGoal={openSellerGoal}/>)}
      {!performance.length && <p>Nenhum vendedor ativo cadastrado.</p>}
     </div>
    </section>
   </>}
 </section>;
}


export function SellerGoalScreen({ sellerId, preview, onBack, onSaved }: {
 sellerId?: string | null;
 preview: boolean;
 onBack: () => void;
 onSaved: () => void;
}) {
 const result = useFinancial('sellers', preview);
 const demo = import.meta.env.DEV && preview;
 const sellers = demo ? [getPreviewSeller()] : result.status === 'ready' ? result.data.sellers : [];
 const seller = sellers.find(item => item.id === sellerId);
 return <section className="seller-performance seller-goal-screen" aria-labelledby="seller-goal-title">
  <header className="seller-goal-header">
   <button type="button" aria-label="Voltar ao desempenho" onClick={onBack}><ArrowLeft aria-hidden="true"/></button>
   <h1 id="seller-goal-title">Meta mensal do vendedor</h1>
  </header>
  {seller ? <SellerGoalForm key={seller.id} seller={seller} demo={demo} onBack={onBack} onSaved={onSaved}/>
   : !demo && result.status !== 'ready'
    ? <FinancialStatus status={result.status} message={result.status === 'error' ? result.message : undefined}/>
    : <p role="alert">Vendedor não encontrado.</p>}
 </section>;
}

function SellerGoalForm({ seller, demo, onBack, onSaved }: {
 seller: SellerWithGoal;
 demo: boolean;
 onBack: () => void;
 onSaved: () => void;
}) {
 const [draft, setDraft] = useState(() => seller.monthlyGoal ? Number(seller.monthlyGoal) : null);
 const [saving, setSaving] = useState(false);
 const [error, setError] = useState('');
 return <form className="performance-panel performance-goal-form" onSubmit={async event => {
  event.preventDefault();
  if (!draft || draft <= 0) { setError('Informe uma meta maior que zero.'); return; }
  setSaving(true);
  setError('');
  try {
   if (demo) previewMonthlyGoal = draft.toFixed(2);
   else await saveSellerMonthlyGoal(seller.id, draft);
   onSaved();
  } catch (error) {
   setError(error instanceof Error ? error.message : 'Não foi possível salvar a meta.');
  } finally {
   setSaving(false);
  }
 }}>
  <h2>{seller.name}</h2>
  <label>Valor da meta mensal <MoneyInput value={draft} onChange={setDraft}/></label>
  {demo && <p className="screen-note">Alterações feitas aqui valem apenas para esta prévia.</p>}
  {error && <p role="alert">{error}</p>}
  <div>
   <button type="submit" disabled={saving}>{saving ? 'Salvando…' : 'Salvar meta'}</button>
   <button type="button" disabled={saving} onClick={onBack}>Cancelar</button>
  </div>
 </form>;
}
