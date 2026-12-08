import type { Page } from './app-types';

export const pageTitles: Record<Page, string> = {
 central: 'Início', clientes: 'Clientes', crm: 'Comercial / CRM', vendas: 'Nova venda',
 obras: 'Obras', novaobra: 'Nova obra', financeiro: 'Financeiro', comissoes: 'Comissões',
 vendedores: 'Desempenho dos vendedores', 'meta-vendedor': 'Meta mensal do vendedor', configuracoes: 'Configurações', notificacoes: 'Notificações',
};
export type AppRoute = { page: Page; project: string | null; seller?: string | null; origin: 'home' | 'obras' | 'vendedores' };
export function readRoute(): AppRoute {
 const params = new URLSearchParams(window.location.hash.slice(1));
 const value = params.get('tela') ?? 'central';
 const page: Page = Object.hasOwn(pageTitles, value) ? value as Page : 'central';
 const origin = params.get('origem');
 return { page, project: page === 'obras' ? params.get('obra') : null, seller: page === 'meta-vendedor' ? params.get('vendedor') : null, origin: origin === 'home' || origin === 'vendedores' ? origin : 'obras' };
}
export function routeHash(route: AppRoute) {
 const params = new URLSearchParams({ tela: route.page });
 if (route.page === 'obras' && route.project) { params.set('obra', route.project); params.set('origem', route.origin); }
 if (route.page === 'meta-vendedor' && route.seller) { params.set('vendedor', route.seller); params.set('origem', route.origin); }
 return `#${params}`;
}
