import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { useEffect } from 'react';
import Head from './components/Head';
import ProjectPhotos from './components/ProjectPhotos';
import ProjectDatePicker from './components/ProjectDatePicker';
import CityInput from './components/CityInput';
import MoneyInput from './components/MoneyInput';
import type { Seller } from './services/api';
import { emptyProject, projectStatuses } from './project-model';
import type { AdditionalCost, ProjectRecord } from './project-model';
import money from './utils/money';
import { CONTOUR_RATE, calculateProjectFinance, calculateProjectCommission } from './project-finance.js';
import { normalizeProject, projectTextLimits, sumCosts, validCost, validateProjectStep } from './project-validation';
export default function ProjectForm({ done, cancel, sellers, loggedSeller }: { sellers: Seller[]; loggedSeller: Pick<Seller, 'id' | 'name'> | null; cancel: () => void; done: (project: ProjectRecord) => Promise<boolean> }) {
 const [costDescription, setCostDescription] = useState(''), [costValue, setCostValue] = useState(''), [costError, setCostError] = useState('');
 const [saving, setSaving] = useState(false);
 const [preparingPhotos, setPreparingPhotos] = useState(false);
 const [numericInputs, setNumericInputs] = useState<Record<string, string>>({});
 const [dateInputs, setDateInputs] = useState({ start: '', end: '', due: '' });
 const [step, setStep] = useState(1), [draft, setDraft] = useState({...emptyProject, sellerId:loggedSeller?.id ?? null}), [error, setError] = useState('');
 const [cepStatus, setCepStatus] = useState('');
 const [cepAttempt, setCepAttempt] = useState(0);
 useEffect(() => {
  const cep = draft.cep;
  if (!/^\d{8}$/.test(cep)) { setCepStatus(''); return; }
  const controller = new AbortController();
  let active = true;
  const timeout = window.setTimeout(() => controller.abort(), 12000);
  setCepStatus('Buscando endereço…');
  async function lookup() {
   try {
    const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: controller.signal });
    if (!response.ok) throw new Error('Falha na consulta');
    const data = await response.json();
    if (!active) return;
    if (data.erro) { setCepStatus('CEP não encontrado. Confira o número ou preencha o endereço manualmente.'); return; }
    if (typeof data.localidade !== 'string' || typeof data.logradouro !== 'string' || typeof data.bairro !== 'string') throw new Error('Endereço inválido');
    setDraft(current => current.cep !== cep ? current : ({...current, city: data.localidade, street: data.logradouro, district: data.bairro}));
    setCepStatus(data.logradouro && data.bairro ? '' : 'Complete os campos de endereço que não foram informados para este CEP.');
   } catch {
    if (active) setCepStatus('Não foi possível consultar o CEP. Tente novamente ou preencha o endereço manualmente.');
   } finally { window.clearTimeout(timeout); }
  }
  void lookup();
  return () => { active = false; window.clearTimeout(timeout); controller.abort(); };
 }, [draft.cep, cepAttempt]);
 const finance = calculateProjectFinance(draft);
 const commissionRate = draft.commission === 'captada' ? 35 : 10;
 const commissionValue = finance.grossProfit === null ? null : calculateProjectCommission(finance.grossProfit, draft.commission);
 const financeRows = [
  ['Valor bruto da obra', finance.totalValue],
  ['Materiais', finance.material],
  ['Mão de obra', finance.labor],
  ['Custos adicionais', finance.otherCosts],
  ['Custos operacionais', finance.totalCosts],
  [`Taxa Contour (${CONTOUR_RATE}%)`, finance.contourFee],
  ['Despesas totais', finance.totalExpenses],
  ['Lucro da obra', finance.grossProfit],
 ] as const;
 const financeSummary = (showInstallment = false) => <section className="finance-summary" aria-label="Resumo financeiro">
  {financeRows.map(([label, amount]) => <div key={label}><span>{label}</span><b>{amount === null ? 'Não disponível' : money.format(amount)}</b></div>)}
  {showInstallment && <div><span>Valor da parcela</span><b>{finance.installmentValue === null ? 'Não disponível' : money.format(finance.installmentValue)}</b></div>}
 </section>;
 function field(key: keyof typeof draft, label: string, type = 'text') {
  if (key === 'value' || key === 'material' || key === 'labor') {
   const empty = key === 'value' ? draft.valueInformed === false : numericInputs[key] === '';
   return <label key={key}>{label}<MoneyInput value={empty ? null : draft[key]} onChange={value => {
    setNumericInputs(current => ({...current, [key]: value === null ? '' : String(value)}));
    setDraft(current => key === 'value'
     ? {...current, value, valueInformed: value !== null}
     : {...current, [key]: value ?? 0});
   }}/></label>;
  }
  if (key === 'client') {
   return <label key={key}>{label}<input type="text" autoComplete="name" maxLength={projectTextLimits.client} value={draft.client} onChange={e => {
    const value = e.currentTarget.value.replace(/[^\p{L}\p{M} ]/gu, '');
    setDraft(current => ({...current, client: value}));
   }}/></label>;
  }
  if (key === 'number') {
   return <label key={key}>{label}<input type="text" inputMode="numeric" autoComplete="off" maxLength={projectTextLimits.number} pattern="[0-9]*" value={draft.number} onChange={e => {
    const value = e.currentTarget.value.replace(/\D/g, '');
    setDraft(current => ({...current, number: value}));
   }}/></label>;
  }
  if (key === 'city') return <CityInput key={key} value={draft.city} onChange={city => setDraft(current => ({...current, city}))}/>;
  if (key === 'phone') {
   const formattedPhone = draft.phone.replace(/^(\d{2})(\d)/, '$1 $2').replace(/^(\d{2} \d{4})(\d)/, '$1-$2');
   return <label key={key}>{label}<input type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="00 0000-0000" maxLength={12} pattern="[0-9]{2} [0-9]{4}-[0-9]{4}" value={formattedPhone} onChange={e => {
    const value = e.currentTarget.value.replace(/\D/g, '').slice(0, 10);
    setDraft(current => ({...current, phone: value}));
   }}/></label>;
  }
  if (key === 'cep') {
   const formattedCep = draft.cep.replace(/^(\d{2})(\d)/, '$1 $2').replace(/^(\d{2} \d{3})(\d)/, '$1-$2');
   return <div key={key}><label>{label}<input type="text" inputMode="numeric" autoComplete="postal-code" placeholder="00 000-000" maxLength={10} pattern="[0-9]{2} [0-9]{3}-[0-9]{3}" value={formattedCep} onChange={e => {
    const value = e.currentTarget.value.replace(/\D/g, '').slice(0, 8);
    setDraft(current => ({...current, cep: value}));
   }}/></label>{cepStatus && <small role="status">{cepStatus}</small>}{cepStatus.startsWith('Não foi possível') && <button type="button" className="text-button" onClick={() => setCepAttempt(current => current + 1)}>Tentar novamente</button>}</div>;
  }
  if (key === 'start' || key === 'end' || key === 'due') {
   return <div key={key} className="project-date-field"><label>{label}<input type="text" inputMode="numeric" placeholder="dd/mm/aaaa" value={dateInputs[key]} onChange={e => {
    const digits = e.currentTarget.value.replace(/\D/g, '').slice(0, 8);
    const day = digits.slice(0, 2);
    const month = digits.slice(2, 4);
    const year = digits.slice(4);
    setDateInputs(current => ({...current, [key]: [day, month, year].filter(Boolean).join('/')}));
    setDraft(current => ({...current, [key]: year.length === 4 ? `${year}-${month}-${day}` : ''}));
   }}/></label><ProjectDatePicker label={label} value={draft[key]} onChange={value => {
     setDateInputs(current => ({...current, [key]: value.split('-').reverse().join('/')}));
     setDraft(current => ({...current, [key]: value}));
   }}/></div>;
  }
  return <label>{label}<input type={type} value={type === 'number' ? numericInputs[key] ?? String(draft[key] ?? '') : String(draft[key] ?? '')} maxLength={projectTextLimits[key as keyof typeof projectTextLimits]} min={key === 'installments' ? 1 : 0} step={type === 'number' ? (key === 'installments' ? '1' : '0.01') : undefined} onChange={e => {
   const value = e.target.value;
   if (type === 'number') setNumericInputs(current => ({...current, [key]: value}));
   setDraft(current => ({...current, [key]: type === 'number' ? Number(value) : value}));
  }}/></label>;
 }
 function setAdditionalCosts(costs: AdditionalCost[]) {
  setDraft(current => ({...current, additionalCosts: costs, other: sumCosts(costs.map(cost => cost.value))}));
 }
 function addAdditionalCost() {
  const value = Number(costValue);
  if (!costDescription.trim() || costDescription.trim().length > 255 || !validCost(value) || value <= 0 || (draft.additionalCosts?.length ?? 0) >= 200) {
   setCostError('Informe uma descrição de até 255 caracteres e um valor positivo com até duas casas decimais. Limite: 200 gastos.');
   return;
  }
  setAdditionalCosts([...(draft.additionalCosts ?? []), {id: crypto.randomUUID(), description: costDescription.trim(), value}]);
  setCostDescription('');
  setCostValue('');
  setCostError('');
 }
 async function next() {
  if (saving || preparingPhotos) return;
  setError('');
  const dates = step === 2 ? [dateInputs.start, dateInputs.end] : step === 3 ? [dateInputs.due] : [];
  if (dates.some(value => value && value.length !== 10)) {
   setError('Complete a data no formato dd/mm/aaaa ou limpe o campo inteiro.');
   return;
  }
  const validationError = validateProjectStep(draft, step);
  if (validationError) return setError(validationError);
  if (step === 3 && (costDescription.trim() || costValue.trim())) return setError('Adicione o gasto que está preenchendo ou limpe sua descrição e valor antes de continuar.');
  if (step === 1 && (!draft.client.trim() || !/^\d{10}$/.test(draft.phone))) return setError('Informe o nome e telefone com 2 dígitos de DDD e 8 dígitos de telefone.');
  if (step === 2 && !draft.name.trim()) return setError('Informe o nome da obra.');
  if (step === 2 && draft.start && draft.end && draft.end < draft.start) return setError('O término deve ser posterior ou igual ao início.');
  if (step === 3 && ([draft.material,draft.labor,draft.other].some(v => !Number.isFinite(v) || v < 0) || !Number.isInteger(draft.installments) || draft.installments < 1)) return setError('Confira os valores e o total de parcelas.');
  if (step === 3 && draft.additionalCosts?.some(cost => !cost.description.trim() || !Number.isFinite(cost.value) || cost.value <= 0)) return setError('Informe uma descrição e um valor maior que zero para cada custo adicional, ou remova o item.');
  if (step === 5) {
   for (let index = 1; index <= 4; index++) {
    const message = validateProjectStep(draft, index);
    if (message) { setStep(index); return setError(message); }
   }
   setSaving(true);
   try { if (!await done(normalizeProject({...draft, id: crypto.randomUUID()}))) setError('Não foi possível salvar. Confira a mensagem apresentada pelo sistema.'); }
   finally { setSaving(false); }
  }
  else setStep(step+1);
 }

 return <><Head eyebrow="Operação" title="Nova obra" action={<button type="button" className="text-button" onClick={cancel}>Cancelar</button>}/><section className="sale-flow panel"><div className="sale-steps">{['Cliente','Informações','Financeiro','Responsáveis','Comissão'].map((l,i)=><div className={i+1<=step?'current':''} key={l}><i>{i+1}</i><span>{l}</span></div>)}</div><div className="sale-content">
 {step===1 && <><h2>Dados do cliente</h2>{field('client','Nome do cliente')}{field('phone','Telefone','tel')}</>}
 {step===2 && <><h2>Informações da obra</h2>{field('name','Nome da obra')}<label>Situação da obra<select value={draft.status} onChange={event => {
  const status = projectStatuses.find(value => value === event.currentTarget.value);
  if (status) setDraft(current => ({...current, status}));
 }}>{projectStatuses.map(status => <option key={status}>{status}</option>)}</select></label>{field('cep','CEP')}{field('city','Cidade')}{field('street','Rua')}{field('number','Número')}{field('district','Bairro')}{field('start','Data de início')}{field('end','Previsão de término')}</>}
 {step===2 && <ProjectPhotos photos={draft.photos} onBusy={setPreparingPhotos} onChange={photos => setDraft(current => ({...current, photos}))}/>}
 {step===3 && <><h2>Contabilidade e contrato</h2>{field('value','Valor total da obra (R$)','number')}{field('material','Custo de material (R$)','number')}{field('labor','Custo de mão de obra (R$)','number')}<section className="additional-costs" aria-labelledby="additional-costs-title">
 <h3 id="additional-costs-title">Custos adicionais</h3>
 <label>Descrição<input value={costDescription} onChange={e => setCostDescription(e.target.value)}/></label>
 <label>Valor (R$)<MoneyInput value={costValue === '' ? null : Number(costValue)} onChange={value => setCostValue(value === null ? '' : String(value))}/></label>
 {costError && <p className="form-error" role="alert">{costError}</p>}
 <button type="button" className="add-cost" onClick={addAdditionalCost}>+ Adicionar gasto</button>
 <ul className="additional-cost-list" aria-label="Gastos adicionais">{(draft.additionalCosts ?? []).map((cost, index) => <li className="additional-cost-item" key={cost.id}><div className="additional-cost-summary"><span>{cost.description}</span><strong>{money.format(cost.value)}</strong></div><button type="button" className="remove-cost" aria-label={`Remover gasto ${index + 1}: ${cost.description}`} onClick={() => setAdditionalCosts((draft.additionalCosts ?? []).filter(item => item.id !== cost.id))}>Remover gasto</button></li>)}</ul>
 </section>{field('installments','Total de parcelas','number')}{field('due','Próximo vencimento')}<label>Forma de pagamento<select value={draft.paymentMethod} onChange={e=>setDraft({...draft,paymentMethod:e.target.value})}>{['Pix','Transferência','Boleto','Cartão','Dinheiro'].map(s=><option key={s}>{s}</option>)}</select></label>{financeSummary()}</>}
 {step===4 && <><h2>Responsáveis</h2><label>Vendedor{loggedSeller
  ? <input value={loggedSeller.name} readOnly/>
  : <select value={draft.sellerId??''} onChange={e=>setDraft({...draft,sellerId:e.target.value||null})}><option value="">Sem vendedor</option>{sellers.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select>
 }</label>{field('painter','Pintor responsável')}{field('notes','Observações')}</>}
 {step===5 && <div className="final-commission"><section><h2>Tipo de comissão</h2><label>Origem da obra<select value={draft.commission} onChange={e=>setDraft({...draft,commission:e.target.value as 'captada'|'repassada'})}><option value="captada">Captada pelo vendedor — 35%</option><option value="repassada">Repassada — 10%</option></select></label></section>{financeSummary(true)}<section className="finance-summary" aria-live="polite" aria-label="Comissão calculada"><h2>Valor da comissão</h2><div><span>Percentual da comissão</span><b>{commissionValue === null ? '' : `${commissionRate}%`}</b></div><div><span>Valor da comissão</span><b>{commissionValue === null ? '' : money.format(commissionValue)}</b></div></section></div>}
 {error && <p className="form-error" role="alert">{error}</p>}<div className="flow-actions"><button disabled={step===1 || saving || preparingPhotos} onClick={()=>{setError('');setStep(step-1)}}>Voltar</button><button className="primary" disabled={saving || preparingPhotos} onClick={() => void next()}>{step===5?'Adicionar Obra':'Próximo'}<ChevronRight/></button></div></div></section></>;
}



