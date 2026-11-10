import { useState } from 'react';
import type { Profile, Role } from './app-types';
import type { ProjectRecord } from './project-model';
import Head from './components/Head';
import ProfileAvatar from './components/ProfileAvatar';

export function SettingsScreen({ profile, role, save, logout }: { profile: Profile; role: Role; save: (profile: Profile) => void; logout: () => void }) {
 const [name, setName] = useState(profile.name);
 return <><Head eyebrow="Minha conta" title="Configurações"/><form className="panel settings-form" onSubmit={e => { e.preventDefault(); if (name.trim()) save({ ...profile, name: name.trim() }); }}>
 <ProfileAvatar profile={profile}/><label>Nome completo<input required maxLength={100} value={name} onChange={e => setName(e.target.value)}/></label>
 <p>Perfil atual: <strong>{role === 'ADMINISTRADOR' ? 'Administrador' : 'Vendedor'}</strong></p>
 <p className="screen-note">O nome exibido pode ser ajustado nesta sessão. As obras são carregadas da sua conta.</p>
 <button className="primary" type="submit">Atualizar nome nesta sessão</button></form>
 <section className="panel settings-form"><h2>Acesso</h2><button type="button" className="text-button" onClick={logout}>Sair da plataforma</button></section></>;
}
export function NotificationsScreen({ projects, open }: { projects: ProjectRecord[]; open: (id: string) => void }) {
 const pending = projects.filter(p => p.due).sort((a, b) => a.due.localeCompare(b.due));
 return <><Head eyebrow="Acompanhamento" title="Notificações"/><section className="panel notification-list"><h2>Vencimentos planejados</h2>
 {pending.length ? pending.map(p => <button key={p.id} onClick={() => open(p.id)}><span><b>{p.name}</b><small>{p.client} · {p.installments} parcela(s) planejadas</small></span><strong>{new Date(`${p.due}T12:00:00`).toLocaleDateString('pt-BR')}</strong></button>) : <p>Nenhum vencimento planejado.</p>}</section></>;
}

