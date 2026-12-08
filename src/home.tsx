import { Building2, ChevronRight, CircleDollarSign, Plus } from 'lucide-react';
import type { Role, Page, Profile } from './app-types';
import type { ProjectRecord } from './project-model';
import Head from './components/Head';
import ProfileAvatar from './components/ProfileAvatar';
import { FinancialOverview, FinancialStatus } from './components/FinancialOverview';
import money from './utils/money';
import Sellers from './vendedores';
import { useFinancial } from './services/financial';
export default function HomeScreen({profile, role, go, projects, recentIds, recentError, openProject, openSellerGoal, preview, projectsLoading, projectError}: {profile: Profile; role: Role; go: (page: Page) => void; projects: ProjectRecord[]; recentIds: string[]; recentError: string; openProject: (id: string) => void; openSellerGoal: (id: string) => void; preview: boolean; projectsLoading: boolean; projectError: string}) {
 const endpoint = role === 'ADMINISTRADOR' ? 'home-summary' : 'me';
 const financial = useFinancial(endpoint, preview);
 const ongoingProjects = projectsLoading || projectError ? '—' : projects.filter(project => project.status === 'Em andamento').length;
 return <><section className="welcome"><ProfileAvatar profile={profile}/><div><p>Olá, <b>{profile.name.split(' ')[0]}!</b></p><span>{role === 'ADMINISTRADOR' ? 'Administrador' : 'Vendedor'}</span></div></section>
 <Head eyebrow="Visão geral" title={role === 'ADMINISTRADOR' ? 'Central de Gestão' : 'Seu dia de trabalho'} action={<button type="button" className="primary" aria-label="Cadastrar nova obra" onClick={()=>go('novaobra')}><Plus aria-hidden="true"/></button>}/>
 {financial.status === 'ready'
  ? <FinancialOverview totals={'totals' in financial.data ? financial.data.totals : financial.data} ongoingProjects={'ongoingProjects' in financial.data ? financial.data.ongoingProjects : ongoingProjects} />
  : <FinancialStatus status={financial.status} message={financial.status === 'error' ? financial.message : undefined} />}
 {role === 'ADMINISTRADOR'
  ? <Sellers preview={preview} projects={projects} projectsLoading={projectsLoading} projectError={projectError} openProject={openProject} openSellerGoal={openSellerGoal}/>
  : <RecentProjects projects={recentIds.flatMap(id => projects.filter(project => project.id === id))} loading={projectsLoading} error={projectError || recentError} openProject={openProject} viewAll={() => go('obras')}/>}
 </>;
}


function RecentProjects({ projects, loading, error, openProject, viewAll }: {
 projects: ProjectRecord[];
 loading: boolean;
 error: string;
 openProject: (id: string) => void;
 viewAll: () => void;
}) {
 return <section className="recent-projects" aria-labelledby="recent-projects-title">
  <header className="recent-projects-header">
   <h2 id="recent-projects-title">Últimas obras acessadas</h2>
   <button type="button" onClick={viewAll}>Ver todas</button>
  </header>
  {loading ? <p role="status">Carregando obras…</p> : error ? <p role="alert">{error}</p> : projects.length === 0
   ? <p>As obras que você abrir ou salvar aparecem aqui.</p>
   : <ul>{projects.map(project => <li key={project.id}>
    <button type="button" className="recent-project" onClick={() => openProject(project.id)}>
     <span className="recent-project-photo">
      {project.photos[0] ? <img src={project.photos[0]} alt="" loading="lazy"/> : <Building2 aria-hidden="true"/>}
     </span>
     <span className="recent-project-info">
      <strong>{project.name}</strong>
      {(project.city || project.client) && <small>{project.city || project.client}</small>}
      {project.status && project.status !== 'Não informado' && <span className="recent-project-status">{project.status}</span>}
      <span className="recent-project-value"><CircleDollarSign aria-hidden="true"/>{project.value === null ? 'Valor não informado' : money.format(project.value)}</span>
     </span>
     <ChevronRight className="recent-project-arrow" aria-hidden="true"/>
    </button>
   </li>)}</ul>}
 </section>;
}
