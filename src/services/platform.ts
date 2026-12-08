import { request } from './api';
import type { CompanyBrand } from './api';
import type { FinancialTotals, SellerFinancials } from './financial';
import type { ProjectRecord } from '../project-model';

export type OperationalRole = 'ADMINISTRADOR' | 'VENDEDOR';
export interface Company extends CompanyBrand {
 id: string;
 nome: string;
 identificacao: string | null;
 ativa: boolean;
 limiteAdmin: number;
 _count: { usuarios: number; obras: number };
}
export interface Account {
 id: string;
 name: string;
 email: string;
 perfil: OperationalRole;
 empresaId: string | null;
 deleteUserDate: string | null;
}
export interface AuditEntry {
 id: string;
 atorId: string;
 empresaId: string | null;
 recursoId: string;
 acao: string;
 detalhes: Record<string, unknown>;
 createdDate: string;
}
export interface SupportOverview {
 totals: FinancialTotals;
 sellers: { sellers: SellerFinancials[]; unassigned: FinancialTotals };
 projects: { id: string; nomeObra: string }[];
 next: string | null;
}

export const platformGet = <T,>(path: string, signal?: AbortSignal) =>
 request<T>('/platform' + path, { signal });
export const platformWrite = <T,>(path: string, method: 'POST' | 'PATCH' | 'DELETE', data?: object) =>
 request<T>('/platform' + path, { method, body: data === undefined ? undefined : JSON.stringify(data) });
export const companySupport = (companyId: string, ticket: string, after?: string) =>
 platformWrite<SupportOverview>('/companies/' + encodeURIComponent(companyId) + '/support', 'POST', { ticket, after });
export const projectSupport = (companyId: string, ticket: string, projectId: string) =>
 platformWrite<{ project: ProjectRecord }>('/companies/' + encodeURIComponent(companyId) + '/support', 'POST', { ticket, projectId });
