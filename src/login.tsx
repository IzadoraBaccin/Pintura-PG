import { useState } from 'react';
import { ChevronRight, Eye, EyeOff } from 'lucide-react';
import { login } from './services/api';
import type { SessionUser } from './services/api';
import type { Role } from './app-types';
const iblLogo = new URL('./logo/ibl-transparente.png', import.meta.url).href;
export default function Login({ enter }: { enter: (user: SessionUser) => void }) {
 const [name,setName]=useState(''), [password,setPassword]=useState('');
 const [busy,setBusy]=useState(false), [error,setError]=useState('');
 const [showPassword,setShowPassword]=useState(false);
 const [role,setRole]=useState<Role>('VENDEDOR');
 async function submit(e: React.FormEvent) {
  e.preventDefault(); if (busy) return; setBusy(true); setError('');
  try { enter(await login(name.trim(),password,role)); }
  catch (err) { setError(err instanceof Error ? err.message : 'Não foi possível entrar.'); }
  finally { setBusy(false); }
 }
 return <div className="login" data-screen="login"><section><div className="login-brand"><div className="login-developer"><img src={iblLogo} alt="IBL" /></div><b>PG Pinturas</b><small>Gestão Comercial e Obras</small></div><h1>Bem-vindo</h1><p>Entre com seu nome cadastrado e senha.</p><form onSubmit={e=>void submit(e)}>
 <label>Nome<input name="username" type="text" required maxLength={191} autoComplete="username" value={name} onChange={e=>setName(e.target.value)}/></label>
 <label htmlFor="login-password">Senha<span className="password-field"><input id="login-password" type={showPassword?'text':'password'} required minLength={8} maxLength={128} autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/><button className="password-toggle" type="button" aria-label={showPassword?'Ocultar senha':'Mostrar senha'} aria-controls="login-password" onClick={()=>setShowPassword(!showPassword)}>{showPassword?<EyeOff aria-hidden="true"/>:<Eye aria-hidden="true"/>}</button></span></label>
 {error && <p role="alert">{error}</p>}
 <fieldset className="login-role-choice" disabled={busy}>
 <legend>Entrar como</legend>
 <div className="login-account-actions">
 <button className={`login-signup-button${role==='ADMINISTRADOR'?' login-create-button':''}`} type="button" aria-pressed={role==='ADMINISTRADOR'} onClick={()=>{setRole('ADMINISTRADOR');setError('');}}>Administrador</button>
 <button className={`login-signup-button${role==='VENDEDOR'?' login-create-button':''}`} type="button" aria-pressed={role==='VENDEDOR'} onClick={()=>{setRole('VENDEDOR');setError('');}}>Vendedor</button>
 <button className={`login-signup-button${role==='SUPERADMIN'?' login-create-button':''}`} type="button" aria-pressed={role==='SUPERADMIN'} onClick={()=>{setRole('SUPERADMIN');setError('');}}>Superadmin</button>
 </div>
 </fieldset>
 <button className="primary login-button" disabled={busy} type="submit">{busy?'Aguarde…':'Entrar na plataforma'}<ChevronRight/></button>
 </form></section></div>;
}
