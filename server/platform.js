import { z } from 'zod';
import { audit, email, fail, operationalPassword, transaction } from './access.js';
import { hashPassword, verifyPassword } from './passwords.js';
import { createFinancialService } from './financial.js';
import { projectView } from './projects.js';

const id = z.string().min(1).max(191);
const name = z.string().trim().min(1).max(191);
const role = z.enum(['ADMINISTRADOR', 'VENDEDOR']);
const color = z.string().regex(/^#[0-9a-f]{6}$/i).nullable();
const logo = z.string().max(350_000)
 .regex(/^data:image\/(png|jpeg);base64,(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/)
 .refine(value => {
  const bytes = Buffer.from(value.split(',')[1], 'base64');
  return value.startsWith('data:image/png;')
   ? bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
   : bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]));
 }, 'Logotipo inválido.').nullable();
const companySchema = z.strictObject({
 nome: name, nomeExibicao: name, identificacao: name.nullable().optional(),
 ativa: z.boolean().optional(), limiteAdmin: z.union([z.literal(1), z.literal(2)]).optional(),
 logo: logo.optional(), corPrincipal: color.optional(), corSecundaria: color.optional(),
});
const accountSchema = z.strictObject({ name, email, perfil: role, empresaId: id });
const provisioning = accountSchema.extend({ password: operationalPassword });
const accountSelect = {
 id: true, name: true, email: true, perfil: true, empresaId: true,
 deleteUserDate: true, createdDate: true,
};
const operationalAccounts = { perfil: { in: ['ADMINISTRADOR', 'VENDEDOR'] } };

async function loadCompany(db, empresaId) {
 const company = await db.empresa.findUnique({ where: { id: empresaId } });
 if (!company) throw fail(404, 'Empresa não encontrada.');
 return company;
}

async function loadAccount(db, accountId) {
 const account = await db.usuario.findFirst({ where: { id: accountId, ...operationalAccounts } });
 if (!account) throw fail(404, 'Conta operacional não encontrada.');
 return account;
}

async function checkAdminLimit(db, company, excludedId, adding = 1) {
 const count = await db.usuario.count({ where: {
  empresaId: company.id, perfil: 'ADMINISTRADOR', deleteUserDate: null,
  ...(excludedId ? { id: { not: excludedId } } : {}),
 } });
 if (count + adding > company.limiteAdmin) throw fail(409, 'Limite de administradores ativos atingido.');
}

async function noWorkReferences(db, accountId) {
 const project = await db.obra.findFirst({
  where: { OR: [{ usuarioId: accountId }, { vendedorId: accountId }] }, select: { id: true },
 });
 if (project) throw fail(409, 'A conta tem vínculos com obras e não pode ser transferida.');
}

export function registerPlatformRoutes(app, db) {
 app.use('/api/platform', (req, _res, next) => {
  if (req.user.perfil !== 'SUPERADMIN') throw fail(403, 'Acesso exclusivo da SUPERADMIN.');
  next();
 });

 const mutate = (req, operation) => transaction(db, async tx => {
  const owner = await tx.usuario.findUnique({ where: { id: req.user.id } });
  if (owner?.perfil !== 'SUPERADMIN' || owner.empresaId !== null || owner.deleteUserDate ||
      owner.sessionVersion !== req.user.sessionVersion) {
   throw fail(401, 'Entre novamente para continuar.');
  }
  return operation(tx);
 });

 app.get('/api/platform/companies', async (_req, res) => {
  res.json(await db.empresa.findMany({
   orderBy: { nome: 'asc' },
   include: { _count: { select: { usuarios: true, obras: { where: { deleteObraDate: null } } } } },
  }));
 });
 app.post('/api/platform/companies', async (req, res) => {
  const input = companySchema.parse(req.body);
  const company = await mutate(req, async tx => {
   const created = await tx.empresa.create({ data: input });
   await audit(tx, req.user.id, created.id, 'EMPRESA_CRIADA', created.id);
   return created;
  });
  res.status(201).json(company);
 });
 app.patch('/api/platform/companies/:id', async (req, res) => {
  const companyId = id.parse(req.params.id);
  const input = companySchema.partial().refine(value => Object.keys(value).length > 0).parse(req.body);
  const company = await mutate(req, async tx => {
   const current = await loadCompany(tx, companyId);
   if (input.limiteAdmin !== undefined) {
    await checkAdminLimit(tx, { ...current, limiteAdmin: input.limiteAdmin }, undefined, 0);
   }
   const updated = await tx.empresa.update({ where: { id: companyId }, data: input });
   if (current.ativa && input.ativa === false) {
    await tx.usuario.updateMany({ where: { empresaId: companyId }, data: { sessionVersion: { increment: 1 } } });
   }
   await audit(tx, req.user.id, companyId, 'EMPRESA_ALTERADA', companyId, { campos: Object.keys(input) });
   return updated;
  });
  res.json(company);
 });

 app.get('/api/platform/users', async (req, res) => {
  const query = z.object({ empresaId: id.optional(), perfil: role.optional(), status: z.enum(['active', 'inactive']).optional() }).parse(req.query);
  res.json(await db.usuario.findMany({
   where: {
    ...operationalAccounts,
    ...(query.empresaId ? { empresaId: query.empresaId } : {}),
    ...(query.perfil ? { perfil: query.perfil } : {}),
    ...(query.status ? { deleteUserDate: query.status === 'active' ? null : { not: null } } : {}),
   },
   select: accountSelect, orderBy: [{ name: 'asc' }, { id: 'asc' }],
  }));
 });
 app.post('/api/platform/users', async (req, res) => {
  const { password, ...input } = provisioning.parse(req.body);
  const passwordHash = await hashPassword(password);
  const account = await mutate(req, async tx => {
   const company = await loadCompany(tx, input.empresaId);
   if (!company.ativa) throw fail(409, 'Ative a empresa para criar contas.');
   if (input.perfil === 'ADMINISTRADOR') await checkAdminLimit(tx, company);
   const created = await tx.usuario.create({ data: { ...input, passwordHash }, select: accountSelect });
   await audit(tx, req.user.id, created.empresaId, 'USUARIO_CRIADO', created.id, { perfil: created.perfil });
   return created;
  });
  res.status(201).json(account);
 });
 app.patch('/api/platform/users/:id', async (req, res) => {
  const accountId = id.parse(req.params.id);
  const input = accountSchema.partial().refine(value => Object.keys(value).length > 0).parse(req.body);
  const account = await mutate(req, async tx => {
   const previous = await loadAccount(tx, accountId);
   const empresaId = input.empresaId ?? previous.empresaId;
   if (!empresaId) throw fail(409, 'Informe a empresa da conta.');
   const company = await loadCompany(tx, empresaId);
   const moving = empresaId !== previous.empresaId;
   if (moving) {
    if (!company.ativa) throw fail(409, 'A empresa de destino está inativa.');
    await noWorkReferences(tx, accountId);
   }
   const perfil = input.perfil ?? previous.perfil;
   if (!previous.deleteUserDate && perfil === 'ADMINISTRADOR') await checkAdminLimit(tx, company, accountId);
   const revoke = moving || perfil !== previous.perfil || (input.email !== undefined && input.email !== previous.email);
   const updated = await tx.usuario.update({
    where: { id: accountId },
    data: { ...input, ...(revoke ? { sessionVersion: { increment: 1 } } : {}) },
    select: accountSelect,
   });
   await audit(tx, req.user.id, empresaId, 'USUARIO_ALTERADO', accountId, {
    campos: Object.keys(input), perfilAnterior: previous.perfil, perfil,
    empresaAnterior: previous.empresaId,
   });
   return updated;
  });
  res.json(account);
 });

 const changeAccess = (path, action, getData) => app.post('/api/platform/users/:id/' + path, async (req, res) => {
  const accountId = id.parse(req.params.id);
  await mutate(req, async tx => {
   const account = await loadAccount(tx, accountId);
   const data = await getData(req.body ?? {}, account);
   if (path === 'reactivate') {
    if (!account.empresaId) throw fail(409, 'Vincule uma empresa ativa à conta antes de reativá-la.');
    const company = await loadCompany(tx, account.empresaId);
    if (!company.ativa) throw fail(409, 'A empresa está inativa.');
    if (account.perfil === 'ADMINISTRADOR') await checkAdminLimit(tx, company, accountId);
   }
   await tx.usuario.update({ where: { id: accountId }, data: { ...data, sessionVersion: { increment: 1 } } });
   await audit(tx, req.user.id, account.empresaId, action, accountId);
  });
  res.status(204).end();
 });
 const empty = z.strictObject({});
 changeAccess('reset-password', 'SENHA_REDEFINIDA', async (body, account) => {
  const { password } = z.strictObject({ password: operationalPassword }).parse(body);
  if (await verifyPassword(password, account.passwordHash)) throw fail(400, 'Escolha uma senha diferente da atual.');
  return { passwordHash: await hashPassword(password) };
 });
 changeAccess('deactivate', 'USUARIO_BLOQUEADO', body => {
  empty.parse(body);
  return { deleteUserDate: new Date() };
 });
 changeAccess('reactivate', 'USUARIO_REATIVADO', body => {
  empty.parse(body);
  return { deleteUserDate: null };
 });
 changeAccess('revoke-sessions', 'SESSOES_REVOGADAS', body => empty.parse(body));

 app.delete('/api/platform/users/:id', async (req, res) => {
  const accountId = id.parse(req.params.id);
  try {
   await mutate(req, async tx => {
    const account = await loadAccount(tx, accountId);
    await tx.usuario.delete({ where: { id: accountId } });
    await audit(tx, req.user.id, account.empresaId, 'USUARIO_EXCLUIDO', accountId, { perfil: account.perfil });
   });
  } catch (err) {
   if (err.code === 'P2003') throw fail(409, 'Esta conta tem vínculos com obras ou auditoria. Use Bloquear conta para impedir o acesso e preservar o histórico.');
   if (err.code === 'P2025') throw fail(404, 'Conta operacional não encontrada.');
   throw err;
  }
  res.status(204).end();
 });

 app.get('/api/platform/audit', async (req, res) => {
  const query = z.object({ empresaId: id.optional(), recursoId: id.optional(), after: id.optional() }).parse(req.query);
  const entries = await db.auditoria.findMany({
   where: { empresaId: query.empresaId, recursoId: query.recursoId },
   ...(query.after ? { cursor: { id: query.after }, skip: 1 } : {}),
   orderBy: [{ createdDate: 'desc' }, { id: 'desc' }], take: 101,
  });
  res.json({ entries: entries.slice(0, 100), next: entries.length > 100 ? entries[99].id : null });
 });

 app.post('/api/platform/companies/:id/support', async (req, res) => {
  const empresaId = id.parse(req.params.id);
  const { ticket, projectId, after } = z.strictObject({
   ticket: z.string().regex(/^[a-zA-Z0-9_-]{3,40}$/), projectId: id.optional(), after: id.optional(),
  }).parse(req.body);
  const result = await mutate(req, async tx => {
   await loadCompany(tx, empresaId);
   if (projectId) {
    const project = await tx.obra.findFirst({
     where: { id: projectId, empresaId, deleteObraDate: null },
     include: { vendedor: { select: { name: true } } },
    });
    if (!project) throw fail(404, 'Obra não encontrada nesta empresa.');
    await audit(tx, req.user.id, empresaId, 'SUPORTE_OBRA', project.id, { ticket });
    return { project: projectView(project) };
   }
   const financial = createFinancialService(tx, empresaId);
   const [totals, sellers, projects] = await Promise.all([
    financial.summary(), financial.sellers(), tx.obra.findMany({
     where: { empresaId, deleteObraDate: null, ...(after ? { id: { gt: after } } : {}) },
     select: { id: true, nomeObra: true }, orderBy: { id: 'asc' }, take: 101,
    }),
   ]);
   await audit(tx, req.user.id, empresaId, 'SUPORTE_EMPRESA', empresaId, { ticket });
   return { totals, sellers, projects: projects.slice(0, 100), next: projects.length > 100 ? projects[99].id : null };
  });
  res.json(result);
 });
}
