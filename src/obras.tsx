import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, Building2, Camera, ClipboardList, MapPin, Plus, Search, UserRound, Wallet } from 'lucide-react';
import Head from './components/Head';
import { projectStatuses } from './project-model';
import type { ProjectRecord, ProjectStatus } from './project-model';
import type { Role } from './app-types';
import money from './utils/money';
import { CONTOUR_RATE, calculateProjectFinance } from './project-finance.js';
const date = (value: string) => value ? new Date(`${value}T12:00:00`).toLocaleDateString('pt-BR') : 'Não informado';
const periods = [
 ['all', 'Todas'], ['month', 'Este mês'], ['year', 'Este ano'], ['custom', 'Personalizado'],
] as const;
const registrationDay = new Intl.DateTimeFormat('sv-SE', {
 timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
});
const normalizeSearch = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR').trim();

export default function Works({ projects, role, open, selected, onSelect, onBack, backLabel, update }: {
 selected: string | null; onSelect: (id: string) => void; onBack: () => void; backLabel: string;
 projects: ProjectRecord[]; role: Role; open: () => void; update: (project: ProjectRecord, status: ProjectStatus) => Promise<boolean>; notify: (text: string) => void;
}) {
 const [query, setQuery] = useState(''), [seller, setSeller] = useState('');
 const [period, setPeriod] = useState<typeof periods[number][0]>('all');
 const [from, setFrom] = useState(''), [to, setTo] = useState('');
 const [savingStatus, setSavingStatus] = useState(false);
 const project = projects.find(p=>p.id===selected);
 if (project) {
  const finance=calculateProjectFinance(project);
  const row=(label:string,value:string)=><div className="detail-row"><span>{label}</span><strong>{value}</strong></div>;
  return <div className="work-detail"><header className="work-detail-header"><button aria-label={backLabel} onClick={onBack}><ArrowLeft/></button><span>{project.id.startsWith('demo-')?`Obra ${project.id.slice(5)}`:'Cadastro da obra'}</span></header>
   <div className="work-detail-title"><div><h1>{project.name}</h1><p>Vendedor: {project.seller}</p></div>{project.status && project.status !== 'Não informado' && <span className="work-status">{project.status}</span>}</div>
   <section className="detail-card">
    <label className="work-status-field">Situação da obra
     <select value={project.status} disabled={savingStatus} onChange={async event => {
      const status = projectStatuses.find(value => value === event.currentTarget.value);
      if (!status) return;
      setSavingStatus(true);
      try { await update(project, status); }
      finally { setSavingStatus(false); }
     }}>
      {project.status === 'Não informado' && <option disabled>Não informado</option>}
      {projectStatuses.map(status => <option key={status}>{status}</option>)}
     </select>
    </label>
   </section>
   <section className="detail-card"><h2><UserRound/>Dados do cliente</h2>{row('Nome',project.client)}{row('Telefone',project.phone||'Não informado')}<div className="detail-address"><small>Endereço</small><p>{[project.street,project.number].filter(Boolean).join(', ')||'Não informado'}<br/>{[project.district,project.city].filter(Boolean).join(' · ')}{project.cep && <><br/>CEP {project.cep}</>}</p></div></section>
   <section className="detail-card"><h2><Wallet/>Contabilidade</h2>{row('Valor bruto da obra',finance.totalValue === null ? 'Não informado' : money.format(finance.totalValue))}{row('Custo de material',money.format(finance.material))}{row('Custo de mão de obra',money.format(finance.labor))}{row('Custos adicionais',money.format(finance.otherCosts))}{project.additionalCosts?.map(cost => <div className="detail-row" key={cost.id}><span>{cost.description}</span><strong>{money.format(cost.value)}</strong></div>)}{row('Custos operacionais',money.format(finance.totalCosts))}{row(`Taxa Contour (${CONTOUR_RATE}%)`,finance.contourFee === null ? 'Não disponível' : money.format(finance.contourFee))}{row('Despesas totais',finance.totalExpenses === null ? 'Não disponível' : money.format(finance.totalExpenses))}{row('Lucro da obra',finance.grossProfit === null ? 'Não disponível' : money.format(finance.grossProfit))}</section>
   <section className="detail-card"><h2><ClipboardList/>Detalhes do contrato</h2>{row('Parcelas planejadas',String(project.installments))}{row('Valor por parcela',finance.installmentValue === null ? 'Não disponível' : money.format(finance.installmentValue))}{row('Última parcela',finance.lastInstallmentValue === null ? 'Não disponível' : money.format(finance.lastInstallmentValue))}{row('Próximo vencimento',date(project.due))}{row('Forma de pagamento',project.paymentMethod)}{row('Situação do pagamento','Não informada')}{row('Início',date(project.start))}{row('Previsão de término',date(project.end))}{row('Pintor responsável',project.painter||'Não informado')}{row('Tipo de comissão',project.commission==='captada'?'Captada — 35%':'Repassada — 10%')}{project.notes && <div className="detail-address"><small>Observações</small><p>{project.notes}</p></div>}</section>
   <section className="detail-card"><h2><Camera/>Fotos da obra</h2><div className="work-photo-grid">{project.photos.map((photo, index) => <div key={index}><img src={photo} alt={`Foto ${index + 1} da obra ${project.name}`} loading="lazy"/></div>)}</div>{!project.photos.length && <p>Nenhuma foto cadastrada.</p>}</section>
  </div>;
 }
 if (selected) return <section className="panel settings-form"><h2>Obra indisponível</h2><p>A obra não foi encontrada ou não está disponível para esta conta.</p><button className="text-button" onClick={onBack}>{backLabel}</button></section>;
 const search = normalizeSearch(query);
 const today = registrationDay.format(new Date());
 const invalidRange = period === 'custom' && !!from && !!to && from > to;
 const filtered = projects.flatMap(project => {
  if ((seller && project.seller !== seller) || !normalizeSearch(`${project.name} ${project.client} ${project.seller} ${project.city}`).includes(search)) return [];
  const registered = project.createdAt ? registrationDay.format(new Date(project.createdAt)) : '';
  if (period === 'month' && !registered.startsWith(today.slice(0, 7))) return [];
  if (period === 'year' && !registered.startsWith(today.slice(0, 4))) return [];
  if (period === 'custom' && (invalidRange || ((from || to) && !registered) || (from && registered < from) || (to && registered > to))) return [];
  return [{ project, registered }];
 });
 return <section className="registered-works">
  <Head eyebrow="Operação" title="Obras cadastradas" action={<button type="button" className="primary" aria-label="Cadastrar nova obra" onClick={open}><Plus aria-hidden="true"/></button>}/>
  <label className="registered-works-search">
   <Search aria-hidden="true"/>
   <input type="search" aria-label="Buscar obras cadastradas" placeholder="Buscar obras cadastradas..." value={query} onChange={event => setQuery(event.currentTarget.value)}/>
  </label>
  <div className="registered-works-periods" role="group" aria-label="Período de cadastro">
   {periods.map(([value, label]) => <button type="button" key={value} aria-pressed={period === value} onClick={() => setPeriod(value)}>{label}</button>)}
  </div>
  {period === 'custom' && <div className="registered-works-dates">
   <label>Cadastro a partir de<input type="date" value={from} onChange={event => setFrom(event.currentTarget.value)}/></label>
   <label>Cadastro até<input type="date" value={to} onChange={event => setTo(event.currentTarget.value)}/></label>
  </div>}
  {role === 'ADMINISTRADOR' && <select className="registered-works-seller" aria-label="Filtrar por vendedor" value={seller} onChange={event => setSeller(event.currentTarget.value)}>
   <option value="">Todos os vendedores</option>
   {[...new Set(projects.map(project => project.seller))].map(name => <option key={name}>{name}</option>)}
  </select>}
  {invalidRange ? <p role="alert">A data final deve ser igual ou posterior à inicial.</p>
   : filtered.length ? <ul className="registered-works-list">{filtered.map(({ project, registered }) => (
    <RegisteredWork key={project.id} project={project} registered={registered} onSelect={onSelect}/>
   ))}</ul> : <p>Nenhuma obra encontrada.</p>}
 </section>;
}

function RegisteredWork({ project, registered, onSelect }: {
 project: ProjectRecord;
 registered: string;
 onSelect: (id: string) => void;
}) {
 const cardRef = useRef<HTMLButtonElement>(null);
 const { totalValue } = calculateProjectFinance(project);

 useLayoutEffect(() => {
  const card = cardRef.current;
  if (!card) return;
  const columns = card.querySelectorAll<HTMLElement>('.registered-work-info, .registered-work-summary');
  const fit = () => {
   const { paddingTop, paddingBottom } = getComputedStyle(card);
   const availableHeight = card.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom);

   for (const column of columns) {
    column.style.removeProperty('--work-text-scale');
    if (column.scrollHeight <= availableHeight) continue;

    let min = 0;
    let max = 1;
    for (let attempt = 0; attempt < 8; attempt++) {
     const scale = (min + max) / 2;
     column.style.setProperty('--work-text-scale', String(scale));
     if (column.scrollHeight <= availableHeight) min = scale;
     else max = scale;
    }
    column.style.setProperty('--work-text-scale', String(min));
   }
  };

  fit();
  const observer = new ResizeObserver(fit);
  observer.observe(card);
  // Font swaps can affect line breaks without resizing the card.
  document.fonts.addEventListener('loadingdone', fit);
  return () => {
   observer.disconnect();
   document.fonts.removeEventListener('loadingdone', fit);
  };
 }, [project, registered]);

 return <li>
  <button ref={cardRef} type="button" className="registered-work" onClick={() => onSelect(project.id)}>
   <Building2 className="registered-work-icon" aria-hidden="true"/>
   <span className="registered-work-info">
    <strong className="registered-work-name">{project.name}</strong>
    {registered && <span className="registered-work-date">Cadastrada em <time dateTime={registered}>{date(registered)}</time></span>}
   </span>
   <span className="registered-work-summary">
    {project.city && <span className="registered-work-location"><MapPin aria-hidden="true"/>{project.city}</span>}
    <strong className="registered-work-total">Total: {totalValue === null ? 'Não informado' : money.format(totalValue)}</strong>
   </span>
  </button>
 </li>;
}
