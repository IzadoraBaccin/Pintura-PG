import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from './app.js';
import { aggregateFinancialProjects } from './financial.js';
import { hashPassword } from './passwords.js';

function obra(vendedorId, valorObra, material = '0', labor = '0', costs = [], fields = {}) {
 return {
  vendedorId, valorObra, custoMaterial: material, custoMaoObra: labor,
  outrosCustos: costs.map(valor => ({ valor })), quantidadeParcelas: 1,
  deleteObraDate: null, empresaId: 'company-a', ...fields,
 };
}

test('financial totals include known costs, net losses and rounding per project', () => {
 const projects = [
  obra('a', '100.12', '10.10', '20.20', ['1.01', '2.02']),
  obra('b', '100.12', '100.98', '1.00'),
  obra(null, null, '3.30', '4.40', ['5.50']),
 ];
 assert.deepEqual(aggregateFinancialProjects(projects), {
  projectCount: 3, missingGrossCount: 1, unassignedCount: 1, lossCount: 1,
  gross: '200.24', material: '114.38', labor: '25.60', additionalCosts: '8.53',
  operatingCosts: '148.51', contourFee: '8.00', expenses: '156.51', profit: '56.93',
 });
});

test('financial totals distinguish empty, unavailable and assessed zero', () => {
 assert.deepEqual(aggregateFinancialProjects([]), {
  projectCount: 0, missingGrossCount: 0, unassignedCount: 0, lossCount: 0,
  gross: null, material: '0.00', labor: '0.00', additionalCosts: '0.00',
  operatingCosts: '0.00', contourFee: null, expenses: '0.00', profit: null,
 });
 const missing = aggregateFinancialProjects([obra(null, null, '2.00')]);
 assert.equal(missing.gross, null);
 assert.equal(missing.contourFee, null);
 assert.equal(missing.expenses, '2.00');
 assert.equal(missing.profit, null);
 const zero = aggregateFinancialProjects([obra('a', '0')]);
 for (const key of ['gross', 'contourFee', 'profit']) assert.equal(zero[key], '0.00');
});

test('aggregation preserves cents beyond JavaScript safe integers', () => {
 const projects = Array.from({ length: 100 }, () => obra('a', '999999999999.99'));
 const totals = aggregateFinancialProjects(projects);
 assert.equal(totals.gross, '99999999999999.00');
 assert.equal(totals.contourFee, '4000000000000.00');
 assert.equal(totals.profit, '95999999999999.00');
});

test('financial API scopes indicators by authenticated role and commercial assignee', async t => {
 const password = 'SenhaABC123';
 const passwordHash = await hashPassword(password);
 const otherPasswordHash = await hashPassword('OutraSenha123');
 const users = [
  { id: 'admin', name: 'Admin', perfil: 'ADMINISTRADOR' },
  { id: 'a', name: 'Mesmo nome', perfil: 'VENDEDOR' },
  { id: 'b', name: 'Mesmo nome', perfil: 'VENDEDOR' },
  { id: 'c', name: 'Sem obras', perfil: 'VENDEDOR' },
  { id: 'd', name: 'Inativo', perfil: 'VENDEDOR', deleteUserDate: new Date() },
  { id: 'other-company', name: 'Vendedor externo', perfil: 'VENDEDOR', empresaId: 'company-b' },
 ].map(user => ({ deleteUserDate: null, empresaId: 'company-a', empresa: { ativa: true }, sessionVersion: 0, ...user, email: user.id + '@example.com', passwordHash: user.id === 'b' ? otherPasswordHash : passwordHash }));
 const projects = [
  obra('a', '1000.00', '0', '0', [], { situacao: 'EM_ANDAMENTO' }),
  obra('b', '500.00', '20.00', '30.00', ['5.00'], { usuarioId: 'a', situacao: 'EM_ANDAMENTO' }),
  obra(null, null, '10.00', '15.00', [], { usuarioId: 'a' }),
  obra('a', '9999.00', '1.00', '0', [], { deleteObraDate: new Date(), situacao: 'EM_ANDAMENTO' }),
  obra('d', '25.00', '0', '0', [], { situacao: 'CONCLUIDA' }),
 ];
 const queries = [];
 const db = {
  usuario: {
   findUnique: async ({ where }) => users.find(user => user.id === where.id || user.email === where.email),
   updateMany: async ({ where, data }) => {
    const seller = users.find(user => Object.entries(where).every(([field, value]) => user[field] === value));
    if (!seller) return { count: 0 };
    seller.metaMensal = Number(data.metaMensal);
    return { count: 1 };
   },
   findMany: async ({ where, select }) => {
    if (where.name !== undefined) return users.filter(user => user.name === where.name);
    assert.deepEqual(where, { empresaId: 'company-a', perfil: 'VENDEDOR', deleteUserDate: null });
    assert.deepEqual(select, { id: true, name: true, metaMensal: true });
    return users.filter(user => user.empresaId === where.empresaId && user.perfil === where.perfil && user.deleteUserDate === null);
   },
  },
  obra: {
   findMany: async ({ where, select }) => {
    queries.push(where);
    assert.equal(where.deleteObraDate, null);
    assert.deepEqual(Object.keys(select).sort(), [
     'custoMaoObra', 'custoMaterial', 'outrosCustos', 'quantidadeParcelas',
     ...(select.vendedor ? ['situacao'] : []), 'valorObra',
     ...(select.vendedor ? ['vendedor'] : []), 'vendedorId',
    ]);
    return projects.filter(project => project.deleteObraDate === where.deleteObraDate && project.empresaId === where.empresaId &&
      (where.vendedorId === undefined || project.vendedorId === where.vendedorId))
     .map(project => select.vendedor ? { ...project, vendedor: users.find(user => user.id === project.vendedorId) ?? null } : project);
   },
  },
 };
 const origin = 'http://localhost:5173';
 const app = createApp(db, { secret: 'x'.repeat(48), origin });
 const server = app.listen(0, '127.0.0.1');
 await new Promise(resolve => server.once('listening', resolve));
 t.after(() => new Promise(resolve => server.close(resolve)));
 const base = 'http://127.0.0.1:' + server.address().port + '/api';
 const get = (path, cookie = '') => fetch(base + '/financial/' + path, { headers: { cookie } });
 async function login(id) {
  const response = await fetch(base + '/auth/login', {
   method: 'POST', headers: { origin, 'Content-Type': 'application/json' },
   body: JSON.stringify({ name: users.find(user => user.id === id).name, password }),
  });
  assert.equal(response.status, 200);
  return response.headers.get('set-cookie').split(';')[0];
 }
 for (const route of ['summary', 'home-summary', 'sellers', 'me']) assert.equal((await get(route)).status, 401);
 assert.equal(queries.length, 0);
 const a = await login('a');
 assert.equal((await get('summary', a)).status, 403);
 assert.equal((await get('home-summary', a)).status, 403);
 assert.equal((await get('sellers?sellerId=b', a)).status, 403);
 assert.equal((await get('sellers/b', a)).status, 404);
 assert.equal(queries.length, 0);
 const own = await get('me?sellerId=b', a);
 assert.equal(own.status, 200);
 const ownData = await own.json();
 assert.equal(ownData.id, 'a');
 assert.equal(ownData.totals.projectCount, 1);
 assert.equal(ownData.totals.gross, '1000.00');
 assert.equal(ownData.totals.profit, '960.00');
 assert.deepEqual(queries.at(-1), { vendedorId: 'a', empresaId: 'company-a', deleteObraDate: null });

 const admin = await login('admin');
 assert.equal((await get('me', admin)).status, 403);
 const groupResponse = await get('sellers', admin);
 assert.equal(groupResponse.status, 200);
 const groups = await groupResponse.json();
 assert.deepEqual(groups.sellers.map(({id, name}) => [id, name]), [
  ['a', 'Mesmo nome'], ['b', 'Mesmo nome'], ['c', 'Sem obras'],
 ]);
 assert.deepEqual(Object.keys(groups.sellers[0]), ['id', 'name', 'monthlyGoal', 'totals']);
 assert.equal(groups.sellers[0].monthlyGoal, null);
 assert.equal(groups.sellers[1].totals.gross, '500.00');
 assert.equal(groups.sellers[1].totals.profit, '425.00');
 assert.equal(groups.sellers[2].totals.projectCount, 0);
 assert.equal(groups.sellers[2].totals.profit, null);
 assert.equal(groups.unassigned.projectCount, 1);
 assert.equal(groups.unassigned.expenses, '25.00');
 assert.equal(groups.unassigned.profit, null);

 const setGoal = (id, goal, cookie) => fetch(base + '/financial/sellers/' + id + '/goal', {
  method: 'PATCH', headers: { origin, cookie, 'Content-Type': 'application/json' },
  body: JSON.stringify({ goal }),
 });
 assert.equal((await setGoal('a', '10000.00', a)).status, 403);
 assert.equal((await setGoal('other-company', '10000.00', admin)).status, 404);
 assert.equal((await setGoal('a', '0.00', admin)).status, 400);
 const savedGoal = await setGoal('a', '10000.50', admin);
 assert.equal(savedGoal.status, 200);
 assert.deepEqual(await savedGoal.json(), { monthlyGoal: '10000.50' });
 const goals = (await (await get('sellers', admin)).json()).sellers;
 assert.equal(goals.find(seller => seller.id === 'a').monthlyGoal, '10000.50');
 assert.equal(goals.find(seller => seller.id === 'b').monthlyGoal, null);

 const summaryResponse = await get('summary', admin);
 assert.equal(summaryResponse.status, 200);
 const summary = await summaryResponse.json();
 assert.equal(summary.projectCount, 4);
 assert.equal(summary.unassignedCount, 1);
 assert.equal(summary.missingGrossCount, 1);
 assert.equal(summary.gross, '1525.00');
 assert.equal(summary.profit, '1409.00');

 projects.push(
  obra(null, '300.00', '0', '0', [], { situacao: 'EM_ANDAMENTO' }),
  obra('other-company', '8000.00', '0', '0', [], { situacao: 'EM_ANDAMENTO' }),
  obra('a', '9000.00', '0', '0', [], { empresaId: 'company-b', situacao: 'EM_ANDAMENTO' }),
 );
 const homeResponse = await get('home-summary?empresaId=company-b', admin);
 assert.equal(homeResponse.status, 200);
 const homeSummary = await homeResponse.json();
 const fullSummary = await (await get('summary', admin)).json();
 assert.equal(fullSummary.gross, '9825.00');
 assert.deepEqual(homeSummary, { ...fullSummary, gross: '1525.00', expenses: '116.00', profit: '1409.00', ongoingProjects: 2 });
 projects.splice(-3);

 projects[1].custoMaterial = '600.00';
 const updated = await (await get('summary', admin)).json();
 assert.equal(updated.profit, '829.00');
 assert.equal(updated.lossCount, 1);

 projects.length = 0;
 const empty = await (await get('summary', admin)).json();
 assert.equal(empty.projectCount, 0);
 assert.equal(empty.profit, null);
});
