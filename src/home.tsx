import { Plus } from 'lucide-react';
import type { Role, Page, Profile } from './app-types';
import type { ProjectRecord } from './project-model';
import Head from './components/Head';
import ProfileAvatar from './components/ProfileAvatar';
import Metric from './components/Metric';
import MonthlyGoal from './components/MonthlyGoal';
export default function HomeScreen({profile, role, go, projects, openProject}: {profile: Profile; role: Role; go: (page: Page) => void; projects: ProjectRecord[]; openProject: (id: string) => void}) {
 return <><section className="welcome"><ProfileAvatar profile={profile}/><div><p>Olá, <b>{profile.name.split(' ')[0]}!</b></p><span>{role === 'ADMINISTRADOR' ? 'Administrador' : 'Vendedor'}</span></div></section>
 <Head eyebrow="Visão geral" title={role === 'ADMINISTRADOR' ? 'Central de Gestão' : 'Seu dia de trabalho'} action={<button className="primary" onClick={()=>go('novaobra')}><Plus/>Nova obra</button>}/>
 <div className="metric-grid"><Metric label="Obras cadastradas" value={String(projects.length)} trend="Cadastros disponíveis para você"/><Metric label="Vendas" value="R$ 0,00" trend="Nenhuma venda registrada"/><Metric label="Comissão liberada" value="R$ 0,00" trend="Nenhuma comissão registrada"/></div>
 <MonthlyGoal achieved={0} target={0}/>
 <section className="panel"><span className="section-label">OBRAS</span><h2>Obras cadastradas</h2>{projects.length ? projects.map(project=><button className="payment-row" key={project.id} onClick={()=>openProject(project.id)}><div><b>{project.name}</b><small>{project.client}</small></div></button>) : <p>Nenhuma obra cadastrada.</p>}</section></>;
}
