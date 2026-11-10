import { useEffect, useState } from 'react';
import { Bell, Building2, CheckCircle2, CircleDollarSign, Coins, Home, LayoutDashboard, Menu, Plus, Settings, Target, Users, X } from 'lucide-react';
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
import Sellers from './vendedores';
import { loadProjects, persistProject } from './services/projects';
import { currentUser, logout, loadSellers, request } from './services/api';
import type { SessionUser, Seller } from './services/api';
import type { ProjectRecord } from './project-model';
import { pageTitles, readRoute, routeHash } from './navigation';
import type { AppRoute } from './navigation';
import { SettingsScreen, NotificationsScreen } from './system-screens';
// Visualização temporária disponível somente no servidor de desenvolvimento.
const localPreview = import.meta.env.DEV && new URLSearchParams(window.location.search).get('preview') === '1';
export default function App() {
    const [projectState, setProjectState] = useState<{ records: ProjectRecord[]; error: string }>({ records: [], error: '' });
    const [role, setRole] = useState<Role>('VENDEDOR'), [profile, setProfile] = useState<Profile>({ name: '', photo: '' });
    const [signed, setSigned] = useState(false), [checking, setChecking] = useState(true), [loading, setLoading] = useState(false);
    const [route, setRoute] = useState(readRoute), [menu, setMenu] = useState(false), [toast, setToast] = useState('');
    const [sellers,setSellers] = useState<Seller[]>([]), [userId,setUserId] = useState('');
    const enter = (user: SessionUser) => { setUserId(user.id); setRole(user.role); setProfile({ name: user.name, photo: user.photo || '' }); setSigned(true); };
    useEffect(() => {
        if (localPreview) {
            enter({ id: 'preview', name: 'Prévia do sistema', email: '', role: 'ADMINISTRADOR', photo: '' });
            setChecking(false);
            return;
        }
        let active = true; currentUser().then(user => { if (active) enter(user); }).catch(() => {}).finally(() => { if (active) setChecking(false); }); return () => { active = false; };
    }, []);
    useEffect(() => {
        if (!signed) return;
        if (localPreview) return;
        let active = true; setLoading(true);
        Promise.all([loadProjects(),loadSellers()]).then(([records,users]) => { if (active) { setProjectState({ records, error: '' }); setSellers(users); } })
            .catch(err => { if (active) setProjectState({ records: [], error: err instanceof Error ? err.message : 'Não foi possível carregar as obras.' }); })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [signed]);
    const { page, project: selectedProject, origin: projectOrigin } = route;
    const changeRoute = (next: AppRoute) => {
        window.location.hash = routeHash(next);
        setRoute(next); setMenu(false); window.scrollTo(0, 0);
    };
    const navigate = (nextPage: Page) => changeRoute({ page: nextPage, project: null, origin: 'obras' });
    const openProject = (id: string, origin: 'home' | 'obras') => changeRoute({ page: 'obras', project: id, origin });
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
    const notify = (text: string) => { setToast(text); window.setTimeout(() => setToast(''), 2500); };
    const saveProject = async (project: ProjectRecord) => {
        if (localPreview) { notify('Prévia visual: entre com seu login para salvar obras.'); return false; }
        try {
            const saved = await persistProject(project);
            setProjectState(current => ({ records: current.records.some(p => p.id === saved.id) ? current.records.map(p => p.id === saved.id ? saved : p) : [saved, ...current.records], error: '' }));
            return true;
        } catch (err) { notify(err instanceof Error ? err.message : 'Não foi possível salvar a obra.'); return false; }
    };
    const signOut = async () => {
        if (localPreview) { window.location.href = window.location.pathname; return; }
        try { await logout(); setSigned(false); setProjectState({ records: [], error: '' }); navigate('central'); }
        catch { notify('Não foi possível sair. Tente novamente.'); }
    };
    const nav = role === 'ADMINISTRADOR' ? [['central', 'Central de Gestão', LayoutDashboard], ['crm', 'Comercial / CRM', Target],
        ['obras', 'Obras', Building2], ['financeiro', 'Financeiro', CircleDollarSign], ['vendedores', 'Vendedores', Users],
        ['comissoes', 'Comissões', Coins], ['clientes', 'Clientes', Users], ['novaobra', 'Nova obra', Plus], ['vendas', 'Nova venda', Plus]] as const : [['central', 'Início', Home],
        ['clientes', 'Clientes', Users], ['crm', 'Oportunidades', Target], ['obras', 'Minhas Obras', Building2],
        ['novaobra', 'Nova obra', Plus], ['vendas', 'Nova Venda', Plus], ['comissoes', 'Comissão', Coins]] as const;
    if (checking) return <div className='login'><p role='status'>Carregando sessão...</p></div>;
    if (!signed)
        return <Login enter={enter}/>;
    return <div className={`app-shell ${role === 'ADMINISTRADOR' ? 'role-admin' : 'role-seller'}`}>
        <button className={`menu-backdrop ${menu ? 'visible' : ''}`} aria-label="Fechar menu" tabIndex={menu ? 0 : -1} onClick={() => setMenu(false)}/><aside aria-label="Menu principal" inert={!menu} className={menu ? 'sidebar show' : 'sidebar'}>
            <div className="brand"><span>PG</span><div>
            <b>PG Pinturas</b>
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

                        <main aria-busy={loading} data-screen={page === 'central' ? 'home' : page === 'novaobra' ? 'nova-obra' : page}>{page === 'central' && <HomeScreen profile={profile} role={role} go={navigate} projects={projectState.records} openProject={id => openProject(id, 'home')}/>}
    {page === 'clientes' && <Customers notify={notify}/>}
                            {page === 'crm' && <CRM notify={notify}/>}
                            {page === 'obras' && <>{loading && <p role='status'>Carregando obras...</p>}{projectState.error && <p role="alert">{projectState.error}</p>}<Works selected={selectedProject} onSelect={id => openProject(id, 'obras')} backLabel={projectOrigin === 'home' ? 'Voltar para Home' : 'Voltar para obras'} onBack={() => { navigate(projectOrigin === 'home' ? 'central' : 'obras'); window.scrollTo(0, 0); }} projects={projectState.records} role={role} update={saveProject} notify={notify} open={() => navigate('novaobra')}/></>}
                            {page === 'novaobra' && <ProjectForm sellers={role==='VENDEDOR'?sellers.filter(s=>s.id===userId):sellers} defaultSellerId={role==='VENDEDOR'?userId:null} cancel={() => navigate('obras')} done={async project => { if (!await saveProject(project)) return false; notify('Obra criada com sucesso!'); navigate('obras'); return true; }}/>} 
                            {page === 'vendas' && <Sale notify={notify}/>} 
                            {page === 'financeiro' && <Finance />} 
                            {page === 'comissoes' && <Commissions role={role}/>}
                            {page === 'vendedores' && <Sellers sellers={sellers}/>}
{page === 'configuracoes' && <SettingsScreen profile={profile} role={role} save={async next => { try { const user=await request<SessionUser>('/auth/me',{method:'PATCH',body:JSON.stringify({name:next.name})}); setProfile({name:user.name,photo:user.photo}); notify('Perfil atualizado!'); } catch(err) { notify(err instanceof Error?err.message:'Não foi possível atualizar o perfil.'); } }} logout={() => void signOut()}/>}
{page === 'notificacoes' && <NotificationsScreen projects={projectState.records} open={id => openProject(id, 'obras')}/>}
                        </main>
                        
                        <nav className="bottom-nav" aria-label="Atalhos">
                            <button aria-label="Início" aria-current={page === 'central' ? 'page' : undefined} onClick={() => navigate('central')}><Home /></button>
                            <button aria-label="Obras" aria-current={page === 'obras' ? 'page' : undefined} onClick={() => navigate('obras')}><Building2 /></button>
                            <button className="quick-add" aria-label="Cadastrar nova obra" onClick={() => navigate('novaobra')}><Plus />
                            </button>
                            <button aria-label="Configurações" aria-current={page === 'configuracoes' ? 'page' : undefined} onClick={() => navigate('configuracoes')}><Settings /></button>
                        </nav>
                    </section>{toast && <div className="toast" role="status"><CheckCircle2 />{toast}</div>}</div>;
}



