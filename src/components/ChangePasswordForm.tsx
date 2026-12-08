import { useState } from 'react';
import type { FormEvent } from 'react';
import { changePassword } from '../services/api';
import { PASSWORD_MAX_LENGTH } from '../password-policy.js';
import { confirmedPassword, PasswordFields } from './PasswordFields';

export default function ChangePasswordForm({ className, length }: { className: string; length?: number }) {
 const [busy, setBusy] = useState(false);
 const [error, setError] = useState('');
 const [saved, setSaved] = useState(false);

 async function submit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  if (busy) return;
  const form = event.currentTarget;
  setBusy(true);
  setError('');
  setSaved(false);
  try {
   const fields = new FormData(form);
   await changePassword(String(fields.get('currentPassword') ?? ''), confirmedPassword(fields, length));
   form.reset();
   setSaved(true);
  } catch (err) {
   setError(err instanceof Error ? err.message : 'Não foi possível alterar a senha.');
  } finally {
   setBusy(false);
  }
 }

 return <form className={className} onSubmit={submit}>
  <h2>Alterar minha senha</h2>
  <p>Ao salvar, as outras sessões da sua conta serão encerradas.</p>
  <fieldset className="change-password-fields" disabled={busy}>
   <label>Senha atual<input name="currentPassword" type="password" autoComplete="current-password" required maxLength={PASSWORD_MAX_LENGTH} /></label>
   <PasswordFields length={length} />
   <button className="primary platform-primary" type="submit">{busy ? 'Aguarde…' : 'Alterar senha'}</button>
  </fieldset>
  {error && <p role="alert">{error}</p>}
  {saved && <p role="status">Senha alterada com sucesso.</p>}
 </form>;
}
