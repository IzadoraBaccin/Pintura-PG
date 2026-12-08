import type { Role } from '../app-types';
export interface CompanyBrand {
 nomeExibicao: string;
 logo: string | null;
 corPrincipal: string | null;
 corSecundaria: string | null;
}
export interface SessionUser { id: string; name: string; email: string; role: Role; photo: string; company: CompanyBrand | null }
export interface Seller { id: string; name: string }
export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
 let response: Response;
 try { response = await fetch('/api' + path, { ...options, credentials: 'same-origin', headers: { 'Content-Type': 'application/json', ...options.headers } }); }
 catch { throw new Error('Não foi possível conectar ao servidor. Tente novamente.'); }
 if (!response.ok) {
  const body = await response.json().catch(() => ({})) as { error?: string };
  throw new Error(body.error ?? 'Não foi possível concluir a operação.');
 }
 return response.status === 204 ? undefined as T : response.json() as Promise<T>;
}
export const currentUser = () => request<SessionUser>('/auth/me');
export const login = (name: string, password: string, role: Role) => request<SessionUser>('/auth/login', { method: 'POST', body: JSON.stringify({name,password,role}) });
export const changePassword = (currentPassword: string, password: string) =>
 request<SessionUser>('/auth/change-password', { method: 'POST', body: JSON.stringify({ currentPassword, password }) });
export const logout = () => request<void>('/auth/logout', { method: 'POST' });
export const loadSellers = () => request<Seller[]>('/users/sellers');
