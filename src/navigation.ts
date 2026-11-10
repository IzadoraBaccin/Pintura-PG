import type { Page } from './app-types';

export const pageTitles: Record<Page, string> = {
 central: 'Início', clientes: 'Clientes', crm: 'Comercial / CRM', vendas: 'Nova venda',
 obras: 'Obras', novaobra: 'Nova obra', financeiro: 'Financeiro', comissoes: 'Comissões',
 vendedores: 'Vendedores', configuracoes: 'Configurações', notificacoes: 'Notificações',
};
export type AppRoute = { page: Page; project: string | null; origin: 'home' | 'obras' };
export function readRoute(): AppRoute {
 const params = new URLSearchParams(window.location.hash.slice(1));
 const value = params.get('tela') ?? 'central';
 const page: Page = Object.hasOwn(pageTitles, value) ? value as Page : 'central';
 return { page, project: page === 'obras' ? params.get('obra') : null, origin: params.get('origem') === 'home' ? 'home' : 'obras' };
}
export function routeHash(route: AppRoute) {
 const params = new URLSearchParams({ tela: route.page });
 if (route.page === 'obras' && route.project) { params.set('obra', route.project); params.set('origem', route.origin); }
 return `#${params}`;
}
