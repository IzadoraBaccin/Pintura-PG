import { useState } from 'react';
import type { FormEvent } from 'react';
import type { Profile } from '../app-types';
import { request } from '../services/api';
import type { SessionUser } from '../services/api';
import ProfileAvatar from './ProfileAvatar';

export default function ChangeNameForm({ profile, onSaved }: {
 profile: Profile;
 onSaved: (profile: Profile) => void;
}) {
 const [name, setName] = useState(profile.name);
 const [busy, setBusy] = useState(false);
 const [error, setError] = useState('');
 const [saved, setSaved] = useState(false);

 async function submit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  const nextName = name.trim();
  if (busy || !nextName || nextName === profile.name) return;
  setBusy(true);
  setError('');
  setSaved(false);
  try {
   const user = await request<SessionUser>('/auth/me', { method: 'PATCH', body: JSON.stringify({ name: nextName }) });
   setName(user.name);
   onSaved({ name: user.name, photo: user.photo });
   setSaved(true);
  } catch (err) {
   setError(err instanceof Error ? err.message : 'Não foi possível alterar o nome.');
  } finally {
   setBusy(false);
  }
 }

 return <form className="panel platform-panel settings-form" onSubmit={submit}>
  <h2>Alterar meu nome</h2>
  <ProfileAvatar profile={profile} />
  <label>Nome completo<input required autoComplete="name" maxLength={191} disabled={busy}
   value={name} onChange={event => { setName(event.target.value); setSaved(false); setError(''); }} /></label>
  <p>Use o novo nome nos próximos logins.</p>
  <button className="primary platform-primary" type="submit" disabled={busy || !name.trim() || name.trim() === profile.name}>
   {busy ? 'Salvando…' : 'Salvar nome'}
  </button>
  {saved && <p role="status">Nome atualizado com sucesso.</p>}
  {error && <p role="alert">{error}</p>}
 </form>;
}
