import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import Platform from './platform';
import { Bell, Building2, CheckCircle2, CircleDollarSign, Coins, Home, LayoutDashboard, Menu, Plus, Settings, Target, Users, UsersRound, X } from 'lucide-react';
import type { Role, Page, Profile } from './app-types';
import ProfileAvatar from './components/ProfileAvatar';
import Login from './login';
import HomeScreen from './home';
import Customers from './clientes';
import CRM from './crm';
import Works from './obras';
import ProjectForm from './nova-obra';
import Sale from './vendas';
import Finance from './financeiro';
import Commissions from './comissoes';
import Sellers, { SellerGoalScreen } from './vendedores';
import { loadProjects, loadRecentProjects, persistProject, persistProjectStatus, recordProjectAccess } from './services/projects';
import { currentUser, logout, loadSellers } from './services/api';
import type { CompanyBrand, SessionUser, Seller } from './services/api';
import type { ProjectRecord, ProjectStatus } from './project-model';
import { pageTitles, readRoute, routeHash } from './navigation';
import type { AppRoute } from './navigation';
import { SettingsScreen, NotificationsScreen } from './system-screens';
// Visualização temporária disponível somente no servidor de desenvolvimento.
const localPreview = import.meta.env.DEV && new URLSearchParams(window.location.search).get('preview') === '1';
export default function App() {
    const [projectState, setProjectState] = useState<{ records: ProjectRecord[]; error: string }>({ records: [], error: '' });
    const [recentIds, setRecentIds] = useState<string[]>([]);
    const [recentError, setRecentError] = useState('');
    const pendingAccess = useRef(Promise.resolve());
    const [role, setRole] = useState<Role>('VENDEDOR'), [profile, setProfile] = useState<Profile>({ name: '', photo: '' });
    const [signed, setSigned] = useState(false), [checking, setChecking] = useState(true), [loading, setLoading] = useState(false);
    const [route, setRoute] = useState(readRoute), [menu, setMenu] = useState(false), [toast, setToast] = useState('');
    const [sellers,setSellers] = useState<Seller[]>([]), [userId,setUserId] = useState('');
    const [company, setCompany] = useState<CompanyBrand | null>(null);
    const enter = (user: SessionUser) => {
        setCompany(user.company); setUserId(user.id); setRole(user.role); setProfile({ name: user.name, photo: user.photo || '' }); setSigned(true); };
    useEffect(() => {
        if (localPreview) {
            enter({ id: 'preview', name: 'Prévia do sistema', email: '', role: 'ADMINISTRADOR', photo: '', company: null });
            setChecking(false);
            return;
        }
        let active = true; currentUser().then(user => { if (active) enter(user); }).catch(() => {}).finally(() => { if (active) setChecking(false); }); return () => { active = false; };
    }, []);
    useEffect(() => {
        if (!signed || role === 'SUPERADMIN') return;
        if (localPreview) return;
        let active = true; setLoading(true);
        Promise.all([loadProjects(), loadSellers(), loadRecentProjects().catch(() => null)])
            .then(([records, users, recent]) => {
                if (active) {
                    setProjectState({ records, error: '' });
                    setSellers(users);
                    setRecentIds(recent ?? []);
                    setRecentError(recent === null ? 'Não foi possível carregar o histórico de obras.' : '');
                }
            })
            .catch(err => { if (active) setProjectState({ records: [], error: err instanceof Error ? err.message : 'Não foi possível carregar as obras.' }); })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [signed, role, userId]);
    const { page, project: selectedProject, origin: projectOrigin } = route;
    const notify = (text: string) => { setToast(text); window.setTimeout(() => setToast(''), 2500); };
    const accessibleProject = projectState.records.some(project => project.id === selectedProject);
    useEffect(() => {
        if (!signed || localPreview || role === 'SUPERADMIN' || !selectedProject || !accessibleProject) return;
        pendingAccess.current = pendingAccess.current.then(async () => {
            try {
                await recordProjectAccess(selectedProject);
                setRecentIds(ids => [selectedProject, ...ids.filter(id => id !== selectedProject)].slice(0, 4));
            } catch {
                notify('Não foi possível registrar o acesso à obra.');
            }
        });
    }, [signed, role, userId, selectedProject, accessibleProject]);
    const changeRoute = (next: AppRoute) => {
        window.location.hash = routeHash(next);
        setRoute(next); setMenu(false); window.scrollTo(0, 0);
    };
    const navigate = (nextPage: Page) => changeRoute({ page: nextPage, project: null, origin: 'obras' });
    const openSellerGoal = (id: string, origin: 'home' | 'vendedores') =>
        changeRoute({ page: 'meta-vendedor', project: null, seller: id, origin });
    const openProject = (id: string, origin: AppRoute['origin']) => changeRoute({ page: 'obras', project: id, origin });
    useEffect(() => {
        const sync = () => { setRoute(readRoute()); setMenu(false); window.scrollTo(0, 0); };
        window.addEventListener('hashchange', sync);
        return () => window.removeEventListener('hashchange', sync);
    }, []);
    useEffect(() => { document.title = `${pageTitles[page]} | PG Pinturas`; }, [page]);
    useEffect(() => {
        if (!menu) return;
        const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenu(false); };
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', close);
        return () => { document.body.style.overflow = previous; window.removeEventListener('keydown', close); };
    }, [menu]);
    const saveProject = async (project: ProjectRecord, status?: ProjectStatus) => {
        if (localPreview) { notify('Prévia visual: entre com seu login para salvar obras.'); return false; }
        try {
            await pendingAccess.current;
            const saved = status ? await persistProjectStatus(project.id, status) : await persistProject(project);
            setRecentIds(ids => [saved.id, ...ids.filter(id => id !== saved.id)].slice(0, 4));
            setProjectState(current => ({ records: current.records.some(p => p.id === saved.id) ? current.records.map(p => p.id === saved.id ? saved : p) : [saved, ...current.records], error: '' }));
            return true;
        } catch (err) { notify(err instanceof Error ? err.message : 'Não foi possível salvar a obra.'); return false; }
    };
    const signOut = async () => {
        if (localPreview) { window.location.href = window.location.pathname; return; }
        try { await pendingAccess.current; await logout(); setRecentIds([]); setRecentError(''); setSigned(false); setCompany(null); setSellers([]); setProjectState({ records: [], error: '' }); navigate('central'); }
        catch { notify('Não foi possível sair. Tente novamente.'); }
    };
    const nav = role === 'ADMINISTRADOR' ? [['central', 'Central de Gestão', LayoutDashboard], ['crm', 'Comercial / CRM', Target],
        ['obras', 'Obras', Building2], ['financeiro', 'Financeiro', CircleDollarSign], ['vendedores', 'Desempenho dos vendedores', UsersRound],
        ['comissoes', 'Comissões', Coins], ['clientes', 'Clientes', Users], ['novaobra', 'Nova obra', Plus], ['vendas', 'Nova venda', Plus]] as const : [['central', 'Início', Home],
        ['clientes', 'Clientes', Users], ['crm', 'Oportunidades', Target], ['obras', 'Minhas Obras', Building2],
        ['novaobra', 'Nova obra', Plus], ['vendas', 'Nova Venda', Plus], ['comissoes', 'Comissão', Coins]] as const;
    if (checking) return <div className='login'><p role='status'>Carregando sessão...</p></div>;
    if (!signed)
        return <Login enter={enter}/>;
    if (role === 'SUPERADMIN') return <Platform profile={profile} onProfileSaved={setProfile} onLogout={signOut} />;
    const projectBackPage = projectOrigin === 'home' ? 'central'
        : projectOrigin === 'vendedores' && role === 'ADMINISTRADOR' ? 'vendedores' : 'obras';
    const theme = {
        ...(company?.corPrincipal ? { '--brand': company.corPrincipal } : {}),
        ...(company?.corSecundaria ? { '--company-secondary': company.corSecundaria } : {}),
    } as CSSProperties;
    return <div style={theme} className={`app-shell ${role === 'ADMINISTRADOR' ? 'role-admin' : 'role-seller'}`}>
        <button className={`menu-backdrop ${menu ? 'visible' : ''}`} aria-label="Fechar menu" tabIndex={menu ? 0 : -1} onClick={() => setMenu(false)}/><aside aria-label="Menu principal" inert={!menu} className={menu ? 'sidebar show' : 'sidebar'}>
            <div className="brand"><span>{company?.logo ? <img className="company-brand-logo" src={company.logo} alt="" /> : "PG"}</span><div>
            <b>{company?.nomeExibicao ?? "PG Pinturas"}</b>
            <small>Gestão Comercial</small>
            </div>
                <button className="mobile-close" aria-label="Fechar menu" onClick={() => setMenu(false)}><X /></button>
            </div>
            <div className="user-card"><ProfileAvatar profile={profile}/><div>
                <b>{profile.name}</b>
                <small>{role === 'ADMINISTRADOR' ? 'Administrador' : 'Vendedor'}</small>
            </div>
            </div>

        <nav aria-label="Telas do sistema">{nav.map(([id, label, Icon]) => <button key={id} aria-current={page === id ? 'page' : undefined} className={page === id ? 'active' : ''} onClick={() => {
                navigate(id);
                setMenu(false);
            }}><Icon />{label}
            </button>)}
        </nav>

        <div className="sidebar-footer">
            <button onClick={() => navigate('configuracoes')}><Settings />Configurações
            </button>
            </div>
                </aside>
                    <section className="content">
                        <header className="topbar">
                            <button className="menu-btn" aria-label="Abrir menu" aria-expanded={menu} onClick={() => setMenu(true)}><Menu /></button>
                            <strong>{selectedProject ? 'Detalhes da obra' : pageTitles[page]}</strong>
                            <button className="bell" aria-label="Abrir notificações" onClick={() => navigate('notificacoes')}><Bell />{projectState.records.some(p => p.due && p.paidInstallments < p.installments) && <i />}</button>
                        </header>

                        <main aria-busy={loading} data-screen={page === 'central' ? 'home' : page === 'novaobra' ? 'nova-obra' : page}>{page === 'central' && <HomeScreen key={userId} preview={localPreview} projectsLoading={loading} projectError={projectState.error} profile={profile} role={role} go={navigate} projects={projectState.records} recentIds={recentIds} recentError={recentError} openProject={id => openProject(id, 'home')} openSellerGoal={id => openSellerGoal(id, 'home')}/>}
    {page === 'clientes' && <Customers notify={notify}/>}
                            {page === 'crm' && <CRM notify={notify}/>}
                            {page === 'obras' && <>{loading && <p role='status'>Carregando obras...</p>}{projectState.error && <p role="alert">{projectState.error}</p>}<Works selected={selectedProject} onSelect={id => openProject(id, 'obras')} backLabel={`Voltar para ${pageTitles[projectBackPage]}`} onBack={() => navigate(projectBackPage)} projects={projectState.records} role={role} update={saveProject} notify={notify} open={() => navigate('novaobra')}/></>}
                            {page === 'novaobra' && <ProjectForm sellers={sellers} loggedSeller={role === 'VENDEDOR' ? { id: userId, name: profile.name } : null} cancel={() => navigate('obras')} done={async project => { if (!await saveProject(project)) return false; notify('Obra criada com sucesso!'); navigate('obras'); return true; }}/>}
                            {page === 'vendas' && <Sale notify={notify}/>} 
                            {page === 'financeiro' && (role === 'ADMINISTRADOR' ? <Finance preview={localPreview} /> : <p role="alert">Sem permissão para consultar o consolidado financeiro.</p>)}
                            {page === 'comissoes' && <Commissions role={role}/>}
                            {page === 'vendedores' && (role === 'ADMINISTRADOR' ? <Sellers preview={localPreview} projects={projectState.records} projectsLoading={loading} projectError={projectState.error} openProject={id => openProject(id, 'vendedores')} openSellerGoal={id => openSellerGoal(id, 'vendedores')} onAdd={() => navigate('novaobra')} /> : <p role="alert">Sem permissão para consultar resultados de outros vendedores.</p>)}
                            {page === 'meta-vendedor' && (role === 'ADMINISTRADOR'
                                ? <SellerGoalScreen sellerId={route.seller} preview={localPreview}
                                    onBack={() => navigate(projectOrigin === 'home' ? 'central' : 'vendedores')}
                                    onSaved={() => { notify('Meta mensal salva.'); navigate(projectOrigin === 'home' ? 'central' : 'vendedores'); }}/>
                                : <p role="alert">Sem permissão para editar metas de vendedores.</p>)}
{page === 'configuracoes' && <SettingsScreen profile={profile} role={role} save={setProfile} logout={() => void signOut()}/>}
{page === 'notificacoes' && <NotificationsScreen projects={projectState.records} open={id => openProject(id, 'obras')}/>}
                        </main>
                        
                        <nav className="bottom-nav" aria-label="Atalhos">
                            <button aria-label="Início" aria-current={page === 'central' ? 'page' : undefined} onClick={() => navigate('central')}><Home /></button>
                            {role === 'ADMINISTRADOR'
                                ? <button aria-label="Desempenho dos vendedores" aria-current={page === 'vendedores' ? 'page' : undefined} onClick={() => navigate('vendedores')}><UsersRound aria-hidden="true"/></button>
                                : <button aria-label="Obras" aria-current={page === 'obras' ? 'page' : undefined} onClick={() => navigate('obras')}><Building2 aria-hidden="true"/></button>}
                            <button className="quick-add" aria-label="Cadastrar nova obra" onClick={() => navigate('novaobra')}><Plus />
                            </button>
                            <button type="button" aria-label="Clientes" aria-current={page === 'clientes' ? 'page' : undefined} onClick={() => navigate('clientes')}><Users aria-hidden="true" /></button>
                            <button aria-label="Configurações" aria-current={page === 'configuracoes' ? 'page' : undefined} onClick={() => navigate('configuracoes')}><Settings /></button>
                        </nav>
                    </section>{toast && <div className="toast" role="status"><CheckCircle2 />{toast}</div>}</div>;
}



