
import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from './app.js';
import { hashPassword, verifyPassword } from './passwords.js';
import { projectSchema, projectData } from './projects.js';
const input={name:'Obra 12A',client:'Cliente',phone:'(11) 99999-9999',material:100,labor:200,installments:2,paymentMethod:'Transferência',commission:'captada',additionalCosts:[{id:'frete',description:'Frete',value:'0.10'},{id:'taxa',description:'Taxa',value:'0.20'}]};
test('origem local aceita as portas do Vite apenas em desenvolvimento',async t=>{
 for (const production of [false,true]) {
  const app=createApp({}, {secret:'x'.repeat(48),origin:'http://localhost:5173',production});
  const server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const url='http://127.0.0.1:'+server.address().port+'/api/auth/logout';
  const send=origin=>fetch(url,{method:'POST',headers:origin?{origin}:{}});
  assert.equal((await send('http://localhost:5173')).status,204);
  assert.equal((await send('http://127.0.0.1:5173')).status,production?403:204);
  for (const origin of ['http://localhost:5174','http://localhost:5175','http://127.0.0.1:5175']) {
   assert.equal((await send(origin)).status,production?403:204);
  }
  for (const origin of [undefined,'null','http://127.0.0.1:5176','https://outro.example','http://localhost.evil.example:5173']) {
   assert.equal((await send(origin)).status,403);
  }
 }
});
test('validação financeira, datas e identificação dos custos',()=>{
 const p=projectSchema.parse(input);assert.equal(p.phone,'11999999999');
 const data=projectData(p);assert.equal(data.formaPagamento,'TRANSFERENCIA');assert.equal(data.outrosCustos[0].valor,'0.10');assert.equal(data.cidade,null);
 for(const invalid of [{material:-1},{labor:0.001},{material:'1000000000000'},{installments:1.5},{start:'2026-02-30'},{start:'2026-10-21',end:'2026-10-20'},{cep:'123'},{additionalCosts:[input.additionalCosts[0],input.additionalCosts[0]]},{photos:['data:image/png;base64,abc']}]) assert.equal(projectSchema.safeParse({...input,...invalid}).success,false,JSON.stringify(invalid));
});
test('hash de senha é salgado e valida letras e números',async()=>{
 const first=await hashPassword('SenhaABC123'), second=await hashPassword('SenhaABC123');assert.notEqual(first,second);assert.ok(await verifyPassword('SenhaABC123',first));assert.equal(await verifyPassword('errada',first),false);assert.equal(await verifyPassword('SenhaABC123','plaintext'),false);
});
test('API cria, redefine e troca senhas permanentes preservando permissões e validade da sessão', async t => {
 const password = 'SenhaLegadaCom21Chars';
 const nextPassword = 'Nova1234';
 const ownPassword = 'Minha789';
 const ownerPassword = 'Super1234567';
 const passwordHash = await hashPassword(password);
 const companyA = { id: 'company-a', ativa: true, limiteAdmin: 2 };
 const companyB = { id: 'company-b', ativa: true, limiteAdmin: 2 };
 const owner = { id: 'owner', name: 'Superadmin', perfil: 'SUPERADMIN', empresaId: null, empresa: null, passwordHash, sessionVersion: 0 };
 const legacy = {
  id: 'legacy', name: 'Vendedor antigo', perfil: 'VENDEDOR', empresaId: companyA.id, empresa: companyA,
  passwordHash, sessionVersion: 0, temporaryUntil: new Date(Date.now() - 60_000),
 };
 const admin = {
  ...legacy, id: 'admin', name: 'Administrador', perfil: 'ADMINISTRADOR', empresaId: companyB.id, empresa: companyB,
  temporaryUntil: new Date(Date.now() + 60_000),
 };
 const blocked = { ...legacy, id: 'blocked', name: 'Bloqueado', deleteUserDate: new Date() };
 const unlinked = { ...blocked, id: 'unlinked', name: 'Sem empresa', empresaId: null, empresa: null };
 const users = [owner, legacy, admin, blocked, unlinked];
 const audits = [];
 const companies = [companyA, companyB];
 const view = (user, select) => select ? Object.fromEntries(Object.keys(select).map(key => [key, user[key]])) : user;
 const update = (user, { sessionVersion, ...data }) => Object.assign(user, {
  ...data, sessionVersion: user.sessionVersion + (sessionVersion?.increment ?? 0),
 });
 const db = {
  usuario: {
   findUnique: async ({ where }) => users.find(user => user.id === where.id),
   findMany: async ({ where, select }) => users
    .filter(user => where.name === undefined || user.name === where.name)
    .filter(user => !where.perfil?.in || where.perfil.in.includes(user.perfil))
    .map(user => view(user, select)),
   findFirst: async ({ where }) => users.find(user => user.id === where.id && where.perfil.in.includes(user.perfil)),
   create: async ({ data, select }) => {
    const user = {
     id: 'seller', sessionVersion: 0, deleteUserDate: null, createdDate: new Date(),
     empresa: companies.find(company => company.id === data.empresaId), ...data,
    };
    users.push(user);
    return view(user, select);
   },
   update: async ({ where, data }) => update(users.find(user => user.id === where.id), data),
   delete: async ({ where }) => {
    if (where.id === 'seller') throw Object.assign(new Error('Vínculo com obra'), { code: 'P2003' });
    const index = users.findIndex(user => user.id === where.id);
    assert.ok(index >= 0);
    users.splice(index, 1);
   },
   updateMany: async ({ where, data }) => {
    const user = users.find(account => account.id === where.id && account.sessionVersion === where.sessionVersion &&
     (account.deleteUserDate ?? null) === where.deleteUserDate);
    if (!user) return { count: 0 };
    update(user, data);
    return { count: 1 };
   },
  },
  empresa: { findUnique: async ({ where }) => {
   assert.equal(typeof where.id, 'string');
   return companies.find(company => company.id === where.id);
  } },
  auditoria: { create: async ({ data }) => { audits.push(data); } },
  obra: { findMany: async ({ where }) => [{ empresaId: companyA.id, vendedorId: 'seller' }, { empresaId: companyB.id, vendedorId: null }]
   .filter(project => project.empresaId === where.empresaId && (!where.vendedorId || project.vendedorId === where.vendedorId))
   .map(project => ({ ...project, valorObra: '100.00', custoMaterial: '0', custoMaoObra: '0', outrosCustos: [], quantidadeParcelas: 1 })) },
  $transaction: async fn => fn(db),
 };
 const origin = 'http://localhost:5173';
 const server = createApp(db, { secret: 'x'.repeat(48), origin }).listen(0, '127.0.0.1');
 await new Promise(resolve => server.once('listening', resolve));
 t.after(() => new Promise(resolve => server.close(resolve)));
 const base = 'http://127.0.0.1:' + server.address().port + '/api';
 const post = (path, body, cookie = '') => fetch(base + path, {
  method: 'POST', headers: { origin, 'Content-Type': 'application/json', cookie }, body: JSON.stringify(body),
 });
 const get = (path, cookie) => fetch(base + path, { headers: { cookie } });
 const login = (name, credential) => post('/auth/login', { name, password: credential });
 async function sessionCookie(response) {
  assert.equal(response.status, 200);
  const cookie = response.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly/);
  const user = await response.json();
  assert.deepEqual(Object.keys(user).sort(), ['company', 'email', 'id', 'name', 'photo', 'role']);
  return cookie.split(';')[0];
 }
 for (const user of users) {
  user.email = user.id + '@example.com';
  user.createdDate = new Date();
  user.deleteUserDate ??= null;
 }
 let ownerSession = await sessionCookie(await login(owner.name, password));
 const legacySession = await sessionCookie(await login(legacy.name, password));
 let adminSession = await sessionCookie(await login(admin.name, password));
 assert.equal((await login(blocked.name, password)).status, 401);
 const missingCompany = await post('/platform/users/unlinked/reactivate', {}, ownerSession);
 assert.equal(missingCompany.status, 409);
 assert.match((await missingCompany.json()).error, /Vincule uma empresa ativa/);
 assert.ok(unlinked.deleteUserDate);
 assert.equal((await get('/auth/me', legacySession)).status, 200);
 assert.equal(legacy.passwordHash, passwordHash);
 const createPath = '/platform/users';
 const sellerInput = { name: 'Novo vendedor', email: 'seller@example.com', perfil: 'VENDEDOR', empresaId: companyA.id };
 const initialPassword = 'SenhaCom20Caracteres';
 assert.equal((await post(createPath, { ...sellerInput, password: 'Curta12' }, ownerSession)).status, 400);
 assert.equal((await post(createPath, { ...sellerInput, password }, ownerSession)).status, 400);
 for (const cookie of [adminSession, legacySession]) {
  assert.equal((await post(createPath, { ...sellerInput, password: initialPassword }, cookie)).status, 403);
  assert.equal((await post('/platform/users/legacy/reset-password', { password: nextPassword }, cookie)).status, 403);
 }
 const created = await post(createPath, { ...sellerInput, password: initialPassword }, ownerSession);
 assert.equal(created.status, 201);
 const seller = users.at(-1);
 assert.equal(Object.hasOwn(seller, 'temporaryUntil'), false);
 assert.match(seller.passwordHash, /^scrypt\$/);
 assert.ok(await verifyPassword(initialPassword, seller.passwordHash));
 assert.deepEqual(await created.json(), { ...sellerInput, id: seller.id, createdDate: seller.createdDate.toISOString(), deleteUserDate: null });
 const list = await get(createPath, ownerSession);
 assert.equal(list.status, 200);
 for (const account of await list.json()) {
  assert.deepEqual(Object.keys(account).sort(), ['createdDate', 'deleteUserDate', 'email', 'empresaId', 'id', 'name', 'perfil']);
 }
 let firstSession = await sessionCookie(await login(seller.name, initialPassword));
 assert.equal((await get('/auth/me', firstSession)).status, 200);
 const ownTotals = await get('/financial/me', firstSession);
 assert.equal((await ownTotals.json()).totals.projectCount, 1);
 const otherTotals = await get('/financial/summary', adminSession);
 assert.equal((await otherTotals.json()).unassignedCount, 1);

 const now = Date.now();
 t.mock.timers.enable({ apis: ['Date'], now });
 t.mock.timers.setTime(now + 8 * 60 * 60 * 1000 + 1000);
 assert.equal((await get('/auth/me', firstSession)).status, 401);
 t.mock.timers.setTime(now + 25 * 60 * 60 * 1000);
 firstSession = await sessionCookie(await login(seller.name, initialPassword));
 ownerSession = await sessionCookie(await login(owner.name, password));
 adminSession = await sessionCookie(await login(admin.name, password));

 const resetPath = '/platform/users/seller/reset-password';
 assert.equal((await post(resetPath, { password }, ownerSession)).status, 400);
 assert.equal((await post(resetPath, { password: initialPassword }, ownerSession)).status, 400);
 assert.equal((await post(resetPath, { password: nextPassword }, ownerSession)).status, 204);
 assert.deepEqual(audits.find(entry => entry.acao === 'SENHA_REDEFINIDA'), {
  atorId: owner.id, empresaId: companyA.id, acao: 'SENHA_REDEFINIDA', recursoId: seller.id, detalhes: {},
 });
 assert.equal((await get('/auth/me', firstSession)).status, 401);
 assert.equal((await login(seller.name, initialPassword)).status, 401);
 const currentSession = await sessionCookie(await login(seller.name, nextPassword));
 const otherSession = await sessionCookie(await login(seller.name, nextPassword));

 const changePath = '/auth/change-password';
 assert.equal((await post(changePath, { currentPassword: password, password: ownPassword }, currentSession)).status, 403);
 assert.equal((await post(changePath, { currentPassword: nextPassword, password }, currentSession)).status, 400);
 assert.equal((await post(changePath, { currentPassword: nextPassword, password: ownPassword, userId: legacy.id }, currentSession)).status, 400);
 const renewed = await sessionCookie(await post(changePath, { currentPassword: nextPassword, password: ownPassword }, currentSession));
 assert.equal((await get('/auth/me', renewed)).status, 200);
 assert.equal((await get('/auth/me', otherSession)).status, 401);
 assert.equal((await login(seller.name, nextPassword)).status, 401);
 assert.equal((await post('/auth/change-temporary-password', { password }, renewed)).status, 404);
 await sessionCookie(await post(changePath, { currentPassword: password, password: ownPassword }, adminSession));
 const previousOwnerName = owner.name;
 const newOwnerName = 'Novo nome do superadministrador';
 const renamed = await fetch(base + '/auth/me', {
  method: 'PATCH', headers: { origin, 'Content-Type': 'application/json', cookie: ownerSession },
  body: JSON.stringify({ name: newOwnerName }),
 });
 assert.equal(renamed.status, 200);
 assert.equal((await renamed.json()).name, newOwnerName);
 assert.equal((await (await get('/auth/me', ownerSession)).json()).name, newOwnerName);
 assert.equal((await login(previousOwnerName, password)).status, 401);
 assert.equal((await post(changePath, { currentPassword: password, password: ownPassword }, ownerSession)).status, 400);
 const renewedOwner = await sessionCookie(await post(changePath, { currentPassword: password, password: ownerPassword }, ownerSession));
 assert.equal((await get('/auth/me', ownerSession)).status, 401);
 assert.equal((await get('/auth/me', renewedOwner)).status, 200);
 assert.equal((await login(newOwnerName, password)).status, 401);
 await sessionCookie(await login(newOwnerName, ownerPassword));

 t.mock.timers.setTime(Date.now() + 25 * 60 * 60 * 1000);
 assert.equal((await get('/auth/me', renewed)).status, 401);
 const sellerSession = await sessionCookie(await login(seller.name, ownPassword));
 const activeLegacySession = await sessionCookie(await login(legacy.name, password));
 const deleteAccount = (id, cookie) => fetch(base + '/platform/users/' + id, { method: 'DELETE', headers: { origin, cookie } });
 ownerSession = await sessionCookie(await login(newOwnerName, ownerPassword));
 assert.equal((await deleteAccount(legacy.id, sellerSession)).status, 403);
 assert.equal((await deleteAccount(owner.id, ownerSession)).status, 404);
 assert.equal((await deleteAccount(seller.id, ownerSession)).status, 409);
 assert.equal((await get('/auth/me', sellerSession)).status, 200);
 assert.equal((await deleteAccount(legacy.id, ownerSession)).status, 204);
 assert.equal((await get('/auth/me', activeLegacySession)).status, 401);
 assert.equal((await login(legacy.name, password)).status, 401);
 assert.deepEqual(audits.find(entry => entry.acao === 'USUARIO_EXCLUIDO'), {
  atorId: owner.id, empresaId: companyA.id, acao: 'USUARIO_EXCLUIDO', recursoId: legacy.id, detalhes: { perfil: 'VENDEDOR' },
 });
});
test('API autentica, protege sessão, aplica autorização e não expõe senha',async t=>{
 let user={id:'seller-1',name:'Vendedor',email:'teste@example.com',perfil:'VENDEDOR',passwordHash:await hashPassword('SenhaABC123'),deleteUserDate:null,empresaId:'company-a',empresa:{ativa:true},sessionVersion:0};
 let listed,created,conflict=false,homonym;
 const recent = [];

 const db={
 $executeRaw: async (_query, usuarioId, obraId) => {
  const index = recent.findIndex(access => access.usuarioId === usuarioId && access.obraId === obraId);
  if (index >= 0) recent.splice(index, 1);
  recent.unshift({ usuarioId, obraId });
 },
 acessoObra: { findMany: async ({ where, take }) => {
  assert.equal(where.obra.empresaId, 'company-a');
  assert.equal(where.obra.deleteObraDate, null);
  return recent.filter(access => access.usuarioId === where.usuarioId).slice(0, take);
 } },
 usuario:{findUnique:async()=>user,findFirst:async()=>({id:'seller-2'}),findMany:async({where})=>[user,homonym].filter(account=>account?.name===where.name)},obra:{
 findMany:async({where})=>{listed=where;return created ? [{...created,lucroLiquido:'999.99'}] : [];},
 create:async({data})=>{created={id:'obra-1',...data,vendedor:null,createdDate:new Date('2025-08-15T12:00:00.000Z'),updatedDate:new Date()};return created;},
 findFirst:async({where,include})=>where.id !== created?.id ? null : include ? created : {id:created.id},updateMany:async({where,data})=>{
  assert.equal(where.empresaId,'company-a');
  assert.deepEqual(where.OR,[{usuarioId:'seller-1'},{vendedorId:'seller-1'}]);
  if (Object.hasOwn(data, 'situacao')) {
   if (where.id !== created.id) return {count:0};
  } else assert.equal(where.updatedDate.toISOString(),created.updatedDate.toISOString());
  assert.equal(Object.hasOwn(data,'lucroLiquido'),false);
  if (conflict) return {count:0};
  created={...created,...data,updatedDate:new Date(created.updatedDate.getTime()+1)};
  return {count:1};
 },findUnique:async()=>created},$transaction:async fn=>fn(db)};
 const app=createApp(db,{secret:'x'.repeat(48),origin:'http://localhost:5173'});
 const server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));t.after(()=>new Promise(resolve=>server.close(resolve)));
 const url='http://127.0.0.1:'+server.address().port;let cookie='';
 const send=(path,method='GET',body,origin='http://localhost:5173')=>fetch(url+'/api'+path,{method,headers:{origin,'Content-Type':'application/json',cookie},body:body===undefined?undefined:JSON.stringify(body)});
 assert.equal((await send('/projects')).status,401);
 assert.equal((await send('/auth/login','POST',{name:user.name,password:'errada123'})).status,401);
 assert.equal((await send('/auth/login','POST',{name:user.email,password:'SenhaABC123'})).status,401);
 const wrongRole=await send('/auth/login','POST',{name:user.name,password:'SenhaABC123',role:'ADMINISTRADOR'});
 assert.equal(wrongRole.status,403);
 assert.equal(wrongRole.headers.get('set-cookie'),null);
 assert.equal((await send('/auth/login','POST',{name:user.name,password:'SenhaABC123',role:'INVALID'})).status,400);
 assert.equal((await send('/auth/login','POST',{name:user.name,password:'SenhaABC123'},'https://outro.example')).status,403);
 homonym={...user,id:'homonym',passwordHash:await hashPassword('OutraSenha123')};
 let response=await send('/auth/login','POST',{name:` ${user.name} `,password:'SenhaABC123',role:'VENDEDOR'});
 assert.equal(response.status,200);
 const sessionUser=await response.json();
 assert.equal(sessionUser.id,user.id);
 assert.equal(sessionUser.passwordHash,undefined);
 homonym={...homonym,passwordHash:user.passwordHash};
 const ambiguous=await send('/auth/login','POST',{name:user.name,password:'SenhaABC123',role:'VENDEDOR'});
 assert.equal(ambiguous.status,401);
 assert.equal(ambiguous.headers.get('set-cookie'),null);
 homonym=undefined;
 assert.match(response.headers.get('set-cookie'),/HttpOnly/);cookie=response.headers.get('set-cookie').split(';')[0];
 assert.equal((await send('/auth/me')).status,200);
 assert.equal((await send('/projects')).status,200);assert.deepEqual(listed.OR,[{usuarioId:'seller-1'},{vendedorId:'seller-1'}]);
 const photos=['data:image/jpeg;base64,/9j/2Q=='];
 response=await send('/projects','POST',{...input,photos,usuarioId:'forged',netProfit:'999.99'});
 assert.equal(response.status,201);
 assert.equal(created.usuarioId,'seller-1');
 assert.equal(created.vendedorId,'seller-1');
 assert.equal(created.empresaId,'company-a');
 let project=await response.json();
 assert.equal(project.other,0.3);
 assert.equal(project.value,null);
 assert.equal(project.valueInformed,false);
 assert.equal(project.contourFee,null);
 assert.equal(project.totalCosts,300.3);
 assert.equal(project.totalExpenses,null);
 assert.equal(project.netProfit,null);
 assert.deepEqual(project.photos,photos);
 assert.equal(Object.hasOwn(created,'lucroLiquido'),false);

 response=await send('/projects','POST',{...input,value:1000,photos,netProfit:'999.99'});
 assert.equal(response.status,201);
 project=await response.json();
 assert.equal(project.contourFee,40);
 assert.equal(project.totalExpenses,340.3);
 assert.equal(project.netProfit,659.7);
 assert.equal(Object.hasOwn(created,'lucroLiquido'),false);
 response=await send('/projects');
 assert.equal(project.createdAt, '2025-08-15T12:00:00.000Z');
 assert.equal(response.status,200);
 assert.equal((await response.json())[0].netProfit,659.7);

 assert.equal((await send('/projects','POST',{...input,sellerId:'seller-2'})).status,403);
 assert.equal((await send('/projects/obra-1','PUT',input)).status,400);
 assert.equal((await send('/projects/obra-1','PUT',{...input,sellerId:'seller-2',updatedAt:project.updatedAt})).status,403);
 response=await send('/projects/obra-1','PUT',{...input,value:1000,material:150,netProfit:{manual:true},updatedAt:project.updatedAt});
 assert.equal(response.status,200);
 project=await response.json();
 assert.equal(project.totalCosts,350.3);
 assert.equal(project.netProfit,609.7);
 assert.deepEqual(project.photos,photos);

 response=await send('/projects/obra-1','PUT',{...input,value:0,material:150,updatedAt:project.updatedAt});
 assert.equal(response.status,200);
 project=await response.json();
 assert.equal(project.value,0);
 assert.equal(project.valueInformed,true);
 assert.equal(project.contourFee,0);
 assert.equal(project.totalExpenses,350.3);
 assert.equal(project.netProfit,-350.3);
 assert.equal((await send('/projects/obra-1/status','PATCH',{status:'Inválida'})).status,400);
 assert.equal((await send('/projects/missing/status','PATCH',{status:'Em andamento'})).status,404);
 response=await send('/projects/obra-1/status','PATCH',{status:'Em andamento'});
 assert.equal(response.status,200);
 assert.equal((await response.json()).status,'Em andamento');
 response=await send('/projects/obra-1/status','PATCH',{status:'Concluída'});
 assert.equal(response.status,200);
 assert.equal((await response.json()).status,'Concluída');
 assert.deepEqual(await (await send('/projects/recent')).json(), ['obra-1']);
 assert.equal((await send('/projects/missing/access','POST')).status, 404);
 recent.unshift(
  { usuarioId: 'seller-2', obraId: 'outra-obra' },
  ...['obra-5', 'obra-4', 'obra-3', 'obra-2'].map(obraId => ({ usuarioId: user.id, obraId })),
 );
 assert.deepEqual(await (await send('/projects/recent')).json(), ['obra-5', 'obra-4', 'obra-3', 'obra-2']);
 assert.equal((await send('/projects/obra-1/access','POST')).status, 204);
 assert.deepEqual(await (await send('/projects/recent')).json(), ['obra-1', 'obra-5', 'obra-4', 'obra-3']);
 assert.equal(recent.filter(access => access.usuarioId === user.id && access.obraId === 'obra-1').length, 1);
 user={...user,perfil:'ADMINISTRADOR'};assert.equal((await send('/projects')).status,200);assert.equal(listed.OR,undefined);
 user={...user,id:'admin-1'};
 response=await send('/auth/login','POST',{name:user.name,password:'SenhaABC123',role:'ADMINISTRADOR'});
 assert.equal(response.status,200);assert.equal((await response.json()).role,'ADMINISTRADOR');
 cookie=response.headers.get('set-cookie').split(';')[0];
 assert.deepEqual(await (await send('/projects/recent')).json(), []);
 assert.equal((await send('/projects/obra-1/access','POST')).status,204);
 assert.deepEqual(await (await send('/projects/recent')).json(), ['obra-1']);
 assert.equal(recent.filter(access => access.usuarioId === 'seller-1' && access.obraId === 'obra-1').length, 1);
 assert.equal((await send('/auth/login','POST',{name:user.name,password:'SenhaABC123',role:'VENDEDOR'})).status,403);
 response=await send('/auth/register','POST',{name:'Novo',email:'novo@example.com',password:'NovaSenha123',perfil:'ADMINISTRADOR'});assert.equal(response.status,403);
 user={...user,deleteUserDate:new Date()};assert.equal((await send('/projects')).status,401);
 response=await send('/auth/logout','POST');assert.equal(response.status,204);assert.match(response.headers.get('set-cookie'),/Expires=Thu, 01 Jan 1970/);
});
