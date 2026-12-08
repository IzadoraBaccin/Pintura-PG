import { useEffect, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import Metric from './components/Metric';
import ChangePasswordForm from './components/ChangePasswordForm';
import { SUPERADMIN_PASSWORD_LENGTH } from './password-policy.js';
import ChangeNameForm from './components/ChangeNameForm';
import type { Profile } from './app-types';
import { confirmedPassword, PasswordFields } from './components/PasswordFields';
import { FinancialBreakdown, FinancialOverview } from './components/FinancialOverview';
import { companySupport, platformGet, platformWrite, projectSupport } from './services/platform';
import type { Account, AuditEntry, Company, SupportOverview } from './services/platform';
import type { ProjectRecord } from './project-model';
import money from './utils/money';
import './platform.css';

const sections = ['Painel', 'Empresas', 'Usuários e acessos', 'Configurações', 'Auditoria', 'Suporte'] as const;
type Section = typeof sections[number];
const message = (error: unknown) => error instanceof Error ? error.message : 'Não foi possível concluir a operação.';
const moneyOrMissing = (value: number | null | undefined) => value == null ? 'Não disponível' : money.format(value);

function usePlatformQuery<T>(path: string | null, revision: number) {
 const [result, setResult] = useState<{ path: string; revision: number; data?: T; error?: string }>();
 useEffect(() => {
  if (!path) return;
  const controller = new AbortController();
  platformGet<T>(path, controller.signal).then(
   data => { if (!controller.signal.aborted) setResult({ path, revision, data }); },
   error => { if (!controller.signal.aborted) setResult({ path, revision, error: message(error) }); },
  );
  return () => controller.abort();
 }, [path, revision]);
 return result?.path === path && result.revision === revision ? result : undefined;
}

function QueryStatus({ error }: { error?: string }) {
 return error ? <p role="alert">{error}</p> : <p role="status">Carregando…</p>;
}

function Editor({ children, save, onSaved, label }: {
 children: ReactNode;
 save: (form: FormData) => Promise<unknown>;
 onSaved: () => void;
 label: string;
}) {
 const [busy, setBusy] = useState(false);
 const [error, setError] = useState('');
 async function submit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  if (busy) return;
  const form = event.currentTarget;
  setBusy(true);
  setError('');
  try { await save(new FormData(form)); form.reset(); onSaved(); }
  catch (err) { setError(message(err)); }
  finally { setBusy(false); }
 }
 return <form className="platform-form" onSubmit={submit}>
  <fieldset disabled={busy}>{children}<button className="platform-primary">{busy ? 'Aguarde…' : label}</button></fieldset>
  {error && <p role="alert">{error}</p>}
 </form>;
}

function CompanyOptions({ companies, empty }: { companies: Company[]; empty: string }) {
 return <><option value="">{empty}</option>{companies.map(company =>
  <option key={company.id} value={company.id}>{company.nomeExibicao}{company.ativa ? '' : ' (inativa)'}</option>,
 )}</>;
}

function readLogo(file: File) {
 return new Promise<string>((resolve, reject) => {
  if (!['image/png', 'image/jpeg'].includes(file.type) || file.size > 250_000) {
   reject(new Error('Escolha um logotipo PNG ou JPEG de até 250 kB.'));
   return;
  }
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.onerror = () => reject(new Error('Não foi possível ler o logotipo.'));
  reader.readAsDataURL(file);
 });
}

function CompanyEditor({ company, onSaved }: { company?: Company; onSaved: () => void }) {
 return <Editor label={company ? 'Salvar empresa' : 'Criar empresa'} onSaved={onSaved} save={async form => {
  const file = form.get('logo');
  const nullable = (key: string) => String(form.get(key) ?? '').trim() || null;
  return platformWrite(company ? '/companies/' + company.id : '/companies', company ? 'PATCH' : 'POST', {
   nome: form.get('nome'), nomeExibicao: form.get('nomeExibicao'), identificacao: nullable('identificacao'),
   ativa: form.get('ativa') === 'on', limiteAdmin: Number(form.get('limiteAdmin')),
   logo: form.get('removeLogo') === 'on' ? null : (file instanceof File && file.size ? await readLogo(file) : company?.logo ?? null),
   corPrincipal: nullable('corPrincipal'), corSecundaria: nullable('corSecundaria'),
  });
 }}>
  <label>Nome cadastral<input name="nome" required maxLength={191} defaultValue={company?.nome} /></label>
  <label>Nome de exibição<input name="nomeExibicao" required maxLength={191} defaultValue={company?.nomeExibicao} /></label>
  <label>Identificação comercial<input name="identificacao" maxLength={191} defaultValue={company?.identificacao ?? ''} /></label>
  <label>Limite de administradores<select name="limiteAdmin" defaultValue={company?.limiteAdmin ?? 2}>
   <option value={1}>1</option><option value={2}>2</option>
  </select></label>
  <label>Cor principal em hexadecimal<input name="corPrincipal" pattern="#[0-9A-Fa-f]{6}" placeholder="#741012" defaultValue={company?.corPrincipal ?? ''} /></label>
  <label>Cor secundária em hexadecimal<input name="corSecundaria" pattern="#[0-9A-Fa-f]{6}" placeholder="#E86523" defaultValue={company?.corSecundaria ?? ''} /></label>
  <label>Logotipo PNG ou JPEG<input type="file" name="logo" accept="image/png,image/jpeg" /></label>
  {company?.logo && <label className="platform-check"><input type="checkbox" name="removeLogo" />Remover logotipo atual</label>}
  <label className="platform-check"><input type="checkbox" name="ativa" defaultChecked={company?.ativa ?? true} />Empresa ativa</label>
 </Editor>;
}

function AccountEditor({ account, companies, onSaved }: { account?: Account; companies: Company[]; onSaved: () => void }) {
 return <Editor label={account ? 'Salvar conta' : 'Criar conta'} onSaved={onSaved} save={form =>
  platformWrite(account ? '/users/' + account.id : '/users', account ? 'PATCH' : 'POST', {
   name: form.get('name'), email: form.get('email'), perfil: form.get('perfil'), empresaId: form.get('empresaId'),
   ...(account ? {} : { password: confirmedPassword(form) }),
  })
 }>
  <label>Nome<input name="name" required maxLength={191} defaultValue={account?.name} /></label>
  <label>E-mail<input name="email" type="email" required maxLength={191} defaultValue={account?.email} /></label>
  <label>Perfil<select name="perfil" defaultValue={account?.perfil ?? 'VENDEDOR'}><option>VENDEDOR</option><option>ADMINISTRADOR</option></select></label>
  <label>Empresa<select name="empresaId" required defaultValue={account?.empresaId ?? ''}><CompanyOptions companies={companies} empty="Selecione uma empresa" /></select></label>
  {!account && <PasswordFields label="Senha" />}
 </Editor>;
}

function Support({ companies }: { companies: Company[] }) {
 const [companyId, setCompanyId] = useState('');
 const [ticket, setTicket] = useState('');
 const [overview, setOverview] = useState<SupportOverview | null>(null);
 const [project, setProject] = useState<ProjectRecord | null>(null);
 const [error, setError] = useState('');
 const [busy, setBusy] = useState(false);
 async function load(action: () => Promise<void>) {
  setBusy(true);
  setError('');
  try { await action(); }
  catch (err) { setError(message(err)); }
  finally { setBusy(false); }
 }
 function openOverview(after?: string) {
  setOverview(null);
  setProject(null);
  return load(async () => setOverview(await companySupport(companyId, ticket, after)));
 }
 return <section className="platform-panel">
  <h2>Suporte auditado</h2>
  <form className="platform-form" onSubmit={event => { event.preventDefault(); void openOverview(); }}>
   <fieldset disabled={busy}>
    <label>Empresa<select required value={companyId} onChange={event => { setCompanyId(event.target.value); setOverview(null); setProject(null); }}>
     <CompanyOptions companies={companies} empty="Selecione uma empresa" />
    </select></label>
    <label>Identificador do chamado<input required value={ticket} pattern="[a-zA-Z0-9_\-]{3,40}" onChange={event => { setTicket(event.target.value); setOverview(null); setProject(null); }} /></label>
    <button className="platform-primary">Consultar empresa</button>
   </fieldset>
  </form>
  {busy && <p role="status">Consultando dados…</p>}
  {error && <p role="alert">{error}</p>}
  {overview && <>
   <FinancialOverview totals={overview.totals} />
   <FinancialBreakdown totals={overview.totals} />
   <h3>Resultados por vendedor</h3>
   {overview.sellers.sellers.map(seller => <details key={seller.id}><summary>{seller.name}</summary>
    <FinancialOverview totals={seller.totals} /><FinancialBreakdown totals={seller.totals} />
   </details>)}
   <details><summary>Sem vendedor</summary><FinancialOverview totals={overview.sellers.unassigned} /></details>
   <h3>Obras</h3>
   {!overview.projects.length && <p>Nenhuma obra nesta consulta.</p>}
   <ul>{overview.projects.map(item => <li key={item.id}>
    <button disabled={busy} onClick={() => { setProject(null); void load(async () => {
     setProject((await projectSupport(companyId, ticket, item.id)).project);
    }); }}>{item.nomeObra}</button>
   </li>)}</ul>
   {overview.next && <button disabled={busy} onClick={() => void openOverview(overview.next ?? undefined)}>Próximas obras</button>}
  </>}
  {project && <article className="platform-work">
   <h3>{project.name}</h3>
   <p>{project.client} · {project.phone}</p>
   <p>{[project.street, project.number, project.district, project.city, project.cep].filter(Boolean).join(', ')}</p>
   <p>Vendedor: {project.seller}. Pintor: {project.painter || 'Não informado'}.</p>
   <p>Início: {project.start || 'Não informado'}. Término previsto: {project.end || 'Não informado'}.</p>
   <p>Pagamento: {project.paymentMethod} em {project.installments} parcela(s). Vencimento: {project.due || 'Não informado'}.</p>
   <p>Comissão: {project.commission === 'captada' ? 'Captada' : 'Repassada'}.</p>
   <p>Bruto: {moneyOrMissing(project.value)}. Lucro: {moneyOrMissing(project.netProfit)}.</p>
   <p>Materiais: {money.format(project.material)}. Mão de obra: {money.format(project.labor)}.</p>
   <ul>{project.additionalCosts?.map(cost => <li key={cost.id}>{cost.description} · {money.format(cost.value)}</li>)}</ul>
   {project.notes && <p>{project.notes}</p>}
   <div className="platform-photos">{project.photos.map((photo, index) => <img key={index} src={photo} alt={`Foto ${index + 1} da obra`} />)}</div>
  </article>}
 </section>;
}

export default function Platform({ profile, onProfileSaved, onLogout }: {
 profile: Profile;
 onProfileSaved: (profile: Profile) => void;
 onLogout: () => Promise<void>;
}) {
 const [section, setSection] = useState<Section>('Painel');
 const [revision, setRevision] = useState(0);
 const [notice, setNotice] = useState('');
 const [companyFilter, setCompanyFilter] = useState('');
 const [roleFilter, setRoleFilter] = useState('');
 const [statusFilter, setStatusFilter] = useState('');
 const [auditResource, setAuditResource] = useState('');
 const [auditCursor, setAuditCursor] = useState('');
 const [action, setAction] = useState<{ id: string; name: string; path: string; label: string } | null>(null);
 const companyQuery = usePlatformQuery<Company[]>('/companies', revision);
 const filters = new URLSearchParams();
 if (section === 'Usuários e acessos') {
  if (companyFilter) filters.set('empresaId', companyFilter);
  if (roleFilter) filters.set('perfil', roleFilter);
  if (statusFilter) filters.set('status', statusFilter);
 }
 const accountQuery = usePlatformQuery<Account[]>(section === 'Painel' || section === 'Usuários e acessos' ? '/users?' + filters : null, revision);
 const auditFilters = new URLSearchParams();
 if (auditResource) auditFilters.set('recursoId', auditResource);
 if (auditCursor) auditFilters.set('after', auditCursor);
 const auditQuery = usePlatformQuery<{ entries: AuditEntry[]; next: string | null }>(
  section === 'Auditoria' ? '/audit?' + auditFilters : null, revision,
 );
 const companies = companyQuery?.data;
 const accounts = accountQuery?.data;
 const updated = (notice = 'Alteração salva.') => { setRevision(current => current + 1); setNotice(notice); setAction(null); };
 function navigate(next: Section) {
  setSection(next); setNotice(''); setAction(null);
  if (next === 'Auditoria') { setAuditResource(''); setAuditCursor(''); }
 }
 return <div className="platform-shell">
  <header className="platform-header"><strong>PG SaaS</strong><button onClick={onLogout}>Sair</button></header>
  <nav aria-label="Administração da plataforma">{sections.map(item =>
   <button key={item} aria-current={item === section ? 'page' : undefined} onClick={() => navigate(item)}>{item}</button>,
  )}</nav>
  <main><h1>{section}</h1>
   {notice && <p role="status">{notice}</p>}
   {section === 'Painel' && (companies && accounts ? <div className="metric-grid">
    <Metric label="Empresas" value={String(companies.length)} />
    <Metric label="Empresas ativas" value={String(companies.filter(company => company.ativa).length)} />
    <Metric label="Empresas inativas" value={String(companies.filter(company => !company.ativa).length)} />
    <Metric label="Administradores" value={String(accounts.filter(account => account.perfil === 'ADMINISTRADOR').length)} />
    <Metric label="Vendedores" value={String(accounts.filter(account => account.perfil === 'VENDEDOR').length)} />
    <Metric label="Total de contas" value={String(accounts.length + 1)} trend="Inclui a conta SUPERADMIN" />
    <Metric label="Contas operacionais bloqueadas" value={String(accounts.filter(account => account.deleteUserDate).length)} />
    <Metric label="Contas operacionais em empresas ativas" value={String(accounts.filter(account =>
     !account.deleteUserDate && companies.some(company => company.id === account.empresaId && company.ativa),
    ).length)} />
   </div> : <QueryStatus error={companyQuery?.error ?? accountQuery?.error} />)}
   {section === 'Empresas' && (companies ? <>
    <details className="platform-panel"><summary>Cadastrar empresa</summary><CompanyEditor onSaved={updated} /></details>
    {!companies.length && <p>Nenhuma empresa cadastrada.</p>}
    {companies.map(company => <details className="platform-panel" key={company.id}>
     <summary>{company.nomeExibicao} · {company.ativa ? 'Ativa' : 'Inativa'}</summary>
     <p>{company._count.usuarios} conta(s) vinculada(s) · {company._count.obras} obra(s) ativa(s)</p>
     <button onClick={() => { setCompanyFilter(company.id); setRoleFilter(''); setStatusFilter(''); navigate('Usuários e acessos'); }}>Consultar usuários</button>
     <CompanyEditor company={company} onSaved={updated} />
    </details>)}
   </> : <QueryStatus error={companyQuery?.error} />)}
   {section === 'Usuários e acessos' && (companies ? <>
    <details className="platform-panel"><summary>Criar conta</summary><AccountEditor companies={companies} onSaved={updated} /></details>
    <div className="platform-filters">
     <label>Empresa<select value={companyFilter} onChange={event => setCompanyFilter(event.target.value)}><CompanyOptions companies={companies} empty="Todas as empresas" /></select></label>
     <label>Perfil<select value={roleFilter} onChange={event => setRoleFilter(event.target.value)}><option value="">Todos</option><option>ADMINISTRADOR</option><option>VENDEDOR</option></select></label>
     <label>Situação<select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="">Todas</option><option value="active">Não bloqueada</option><option value="inactive">Bloqueada</option></select></label>
    </div>
    {action && <section className="platform-panel" aria-label={action.label}>
     <h2>{action.label} · {action.name}</h2>
     <Editor key={action.id + action.path} label={action.label} onSaved={() => updated(action.path === 'delete'
      ? 'Conta excluída com sucesso.' : action.path === 'reset-password'
       ? 'Senha redefinida com sucesso. A nova senha já está válida para os próximos acessos.' : undefined)} save={form => {
      const path = '/users/' + encodeURIComponent(action.id);
      if (action.path === 'delete') return platformWrite(path, 'DELETE');
      return platformWrite(path + '/' + action.path, 'POST', action.path === 'reset-password' ? { password: confirmedPassword(form) } : {});
     }}>
      {action.path === 'reset-password' && <>
       <PasswordFields />
       <label className="platform-check"><input type="checkbox" required />Confirmo a redefinição e o encerramento das sessões anteriores.</label>
      </>}
      {action.path === 'delete' && <label className="platform-check"><input type="checkbox" required />
       Confirmo a exclusão permanente desta conta e o encerramento das sessões.
      </label>}
      <button type="button" onClick={() => setAction(null)}>Cancelar</button>
     </Editor>
    </section>}
    {accounts ? <>
     {!accounts.length && <p>Nenhuma conta encontrada.</p>}
     {accounts.map(account => <details className="platform-panel" key={account.id}>
      <summary>{account.name} · {account.perfil} · {account.deleteUserDate ? 'Bloqueada' : 'Não bloqueada'}</summary>
      <p>{account.email} · {companies.find(company => company.id === account.empresaId)?.nomeExibicao ?? 'Empresa pendente'}</p>
      {account.deleteUserDate && !account.empresaId && <p>Selecione uma empresa ativa abaixo e salve a conta para liberar a reativação.</p>}
      <div className="platform-actions">
       {[
        { path: 'reset-password', label: 'Redefinir senha' },
        { path: 'revoke-sessions', label: 'Revogar sessões' },
        account.deleteUserDate ? { path: 'reactivate', label: 'Reativar conta' } : { path: 'deactivate', label: 'Bloquear conta' },
        { path: 'delete', label: 'Excluir conta' },
       ].map(item => <button key={item.path} disabled={item.path === 'reactivate' && !account.empresaId} onClick={() => { setAction({ ...item, id: account.id, name: account.name }); window.scrollTo(0, 0); }}>{item.label}</button>)}
       <button onClick={() => { navigate('Auditoria'); setAuditResource(account.id); }}>Consultar histórico</button>
      </div>
      <AccountEditor account={account} companies={companies} onSaved={updated} />
     </details>)}
    </> : <QueryStatus error={accountQuery?.error} />}
   </> : <QueryStatus error={companyQuery?.error} />)}
   {section === 'Configurações' && <>
    <ChangeNameForm profile={profile} onSaved={onProfileSaved} />
    <ChangePasswordForm className="platform-panel platform-form" length={SUPERADMIN_PASSWORD_LENGTH} />
    <section className="platform-panel"><h2>Política de acesso</h2>
    <p>Somente o superadministrador pode criar contas e redefinir a senha de outros usuários.</p>
    <p>O limite de administradores e a identidade visual são definidos no cadastro de cada empresa.</p>
   </section></>}
   {section === 'Auditoria' && <>
    {auditResource && <button onClick={() => { setAuditResource(''); setAuditCursor(''); }}>Mostrar todas as ações</button>}
    {auditQuery?.data ? <section className="platform-panel">
     {!auditQuery.data.entries.length && <p>Nenhuma ação encontrada.</p>}
     <ul>{auditQuery.data.entries.map(entry => <li key={entry.id}>
      <b>{entry.acao.replaceAll('_', ' ')}</b> · {new Date(entry.createdDate).toLocaleString('pt-BR')}
      <p>Ator {entry.atorId} · Recurso {entry.recursoId}{entry.empresaId ? ' · Empresa ' + entry.empresaId : ''}</p>
      {Object.keys(entry.detalhes).length > 0 && <p>{Object.entries(entry.detalhes).map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : String(value)}`).join(' · ')}</p>}
     </li>)}</ul>
     {auditCursor && <button onClick={() => setAuditCursor('')}>Voltar às ações recentes</button>}
     {auditQuery.data.next && <button onClick={() => setAuditCursor(auditQuery.data?.next ?? '')}>Ações anteriores</button>}
    </section> : <QueryStatus error={auditQuery?.error} />}
   </>}
   {section === 'Suporte' && (companies ? <Support companies={companies} /> : <QueryStatus error={companyQuery?.error} />)}
  </main>
 </div>;
}
