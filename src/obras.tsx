import { useState } from 'react';
import { ArrowLeft, Camera, ChevronRight, ClipboardList, Plus, UserRound, Wallet } from 'lucide-react';
import Head from './components/Head';
import type { ProjectRecord } from './project-model';
import type { Role } from './app-types';
import money from './utils/money';
import { calculateProjectFinance } from './project-finance.js';
const date = (value: string) => value ? new Date(`${value}T12:00:00`).toLocaleDateString('pt-BR') : 'Não informado';
export default function Works({ projects, role, open, selected, onSelect, onBack, backLabel }: {
 selected: string | null; onSelect: (id: string) => void; onBack: () => void; backLabel: string;
 projects: ProjectRecord[]; role: Role; open: () => void; update: (project: ProjectRecord) => Promise<boolean>; notify: (text: string) => void;
}) {
 const [query, setQuery] = useState(''), [seller, setSeller] = useState('');
 const project = projects.find(p=>p.id===selected);
 if (project) {
  const finance=calculateProjectFinance(project);
  const cost=finance.totalCosts;
  const row=(label:string,value:string)=><div className="detail-row"><span>{label}</span><strong>{value}</strong></div>;
  return <div className="work-detail"><header className="work-detail-header"><button aria-label={backLabel} onClick={onBack}><ArrowLeft/></button><span>{project.id.startsWith('demo-')?`Obra ${project.id.slice(5)}`:'Cadastro da obra'}</span></header>
   <div className="work-detail-title"><div><h1>{project.name}</h1><p>Vendedor: {project.seller}</p></div><span className="work-status">{project.status}</span></div>
   <section className="detail-card"><h2><UserRound/>Dados do cliente</h2>{row('Nome',project.client)}{row('Telefone',project.phone||'Não informado')}<div className="detail-address"><small>Endereço</small><p>{[project.street,project.number].filter(Boolean).join(', ')||'Não informado'}<br/>{[project.district,project.city].filter(Boolean).join(' · ')}{project.cep && <><br/>CEP {project.cep}</>}</p></div></section>
   <section className="detail-card"><h2><Wallet/>Contabilidade</h2>{row('Valor da obra',finance.totalValue === null ? 'Não informado' : money.format(finance.totalValue))}{row('Custo de material',money.format(project.material))}{row('Custo de mão de obra',money.format(project.labor))}{row('Custos adicionais',money.format(finance.otherCosts))}{project.additionalCosts?.map(cost => <div className="detail-row" key={cost.id}><span>{cost.description}</span><strong>{money.format(cost.value)}</strong></div>)}{row('Total de custos',money.format(cost))}{row('Contour 1.5%',finance.contourFee === null ? 'Não disponível' : money.format(finance.contourFee))}{row('Margem bruta (R$)',finance.grossProfit === null ? 'Não disponível' : money.format(finance.grossProfit))}</section>
   <section className="detail-card"><h2><ClipboardList/>Detalhes do contrato</h2>{row('Parcelas planejadas',String(project.installments))}{row('Valor por parcela',finance.installmentValue === null ? 'Não disponível' : money.format(finance.installmentValue))}{row('Última parcela',finance.lastInstallmentValue === null ? 'Não disponível' : money.format(finance.lastInstallmentValue))}{row('Próximo vencimento',date(project.due))}{row('Forma de pagamento',project.paymentMethod)}{row('Situação do pagamento','Não informada')}{row('Início',date(project.start))}{row('Previsão de término',date(project.end))}{row('Pintor responsável',project.painter||'Não informado')}{row('Tipo de comissão',project.commission==='captada'?'Captada — 35%':'Repassada — 10%')}{project.notes && <div className="detail-address"><small>Observações</small><p>{project.notes}</p></div>}</section>
   <section className="detail-card"><h2><Camera/>Fotos da obra</h2><div className="work-photo-grid">{project.photos.map((photo, index) => <div key={index}><img src={photo} alt={`Foto ${index + 1} da obra ${project.name}`} loading="lazy"/></div>)}</div>{!project.photos.length && <p>Nenhuma foto cadastrada.</p>}</section>
  </div>;
 }
 if (selected) return <section className="panel settings-form"><h2>Obra indisponível</h2><p>A obra não foi encontrada ou não está disponível para esta conta.</p><button className="text-button" onClick={onBack}>{backLabel}</button></section>;
 const filtered=projects.filter(p=>(!seller||p.seller===seller)&&`${p.name} ${p.client} ${p.seller}`.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR')));
 return <><Head eyebrow="Operação" title={role==='ADMINISTRADOR'?'Todas as obras':'Obras'} action={<button className="primary" aria-label="Cadastrar nova obra" onClick={open}><Plus/>Nova obra</button>}/><div className="works-filters"><label>Buscar obra ou cliente<input placeholder="Digite o nome" value={query} onChange={e=>setQuery(e.target.value)}/></label><label>Vendedor<select value={seller} onChange={e=>setSeller(e.target.value)}><option value="">Todos os vendedores</option>{[...new Set(projects.map(p=>p.seller))].map(s=><option key={s}>{s}</option>)}</select></label></div><p className="works-count">{filtered.length} obras encontradas</p><div className="work-grid">{filtered.map(p=><button className="work-card work-open" key={p.id} onClick={()=>onSelect(p.id)}><div className="work-title"><div><b>{p.name}</b><small>{p.client}</small></div><ChevronRight/></div><span className="tag">{p.status}</span><footer>Vendedor: {p.seller}<span>Ver obra →</span></footer></button>)}</div>{!filtered.length&&<p>Nenhuma obra encontrada.</p>}</>;
}


