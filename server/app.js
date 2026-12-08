import express from 'express';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import { SignJWT, jwtVerify } from 'jose';
import { z } from 'zod';
import { hashPassword, verifyPassword } from './passwords.js';
import { createFinancialService } from './financial.js';
import { projectSchema, projectStatusSchema, projectStatusData, projectData, projectView, projectAccess } from './projects.js';
import { registerPlatformRoutes } from './platform.js';
import { accountAvailable, audit, brandSelect, companyForSession, fail, operationalPassword, superadminPassword, transaction } from './access.js';

const existingPassword = z.string().min(8).max(128);
const loginCredentials = z.object({
 name: z.string().trim().min(1).max(191),
 password: existingPassword,
 role: z.enum(['VENDEDOR','ADMINISTRADOR','SUPERADMIN']).optional(),
});
const companyInclude = { empresa: { select: companyForSession } };
const publicUser = user => ({
 id: user.id, name: user.name, email: user.email, role: user.perfil, photo: user.photoUrl ?? '',
 company: user.empresa && Object.fromEntries(Object.keys(brandSelect).map(key => [key, user.empresa[key]])),
});
export function createApp(db, {secret, origin, production=false}) {
 if (!secret || secret.length < 32) throw new Error('SESSION_SECRET precisa de pelo menos 32 caracteres.');
 const app = express(), key = new TextEncoder().encode(secret);
 const allowedOrigins = new Set([origin]);
 if (!production) {
  const local = new URL(origin);
  if (['localhost','127.0.0.1'].includes(local.hostname)) {
   // O Vite pode usar as portas seguintes quando a 5173 está ocupada.
   const ports = new Set([local.port, '5173', '5174', '5175']);
   for (const hostname of ['localhost','127.0.0.1']) {
    for (const port of ports) {
     local.hostname = hostname;
     local.port = port;
     allowedOrigins.add(local.origin);
    }
   }
  }
 }
 const dummyHash = hashPassword('invalid-password');
 const cookie = {httpOnly:true,secure:production,sameSite:'strict',path:'/'};
 app.disable('x-powered-by');
 app.use('/api', (_req,res,next)=>{res.set('Cache-Control','no-store');next();});
 app.use('/api', (req,res,next)=>{
  if (!['GET','HEAD','OPTIONS'].includes(req.method) && !allowedOrigins.has(req.get('origin'))) return res.status(403).json({error:'Origem da requisição não permitida.'});
  next();
 });
 app.use(express.json({limit:'8mb'}),cookieParser());
 const limiter=rateLimit({windowMs:15*60*1000,limit:30,standardHeaders:'draft-8',legacyHeaders:false,message:{error:'Muitas tentativas. Aguarde alguns minutos.'}});
 async function session(res,user) {
  const token=await new SignJWT({ version: user.sessionVersion }).setProtectedHeader({alg:'HS256'}).setSubject(user.id).setIssuedAt().setExpirationTime('8h').setIssuer('pg-pinturas').setAudience('pg-app').sign(key);
  res.cookie('pg_session',token,{...cookie,maxAge:8*60*60*1000});
  return publicUser(user);
 }
 app.get('/api/health',async (_req,res)=>{await db.$queryRaw`SELECT 1`;res.json({status:'ok'});});
 app.post('/api/auth/login',limiter,async(req,res)=>{
  const input=loginCredentials.parse(req.body);
  const candidates = await db.usuario.findMany({ where: { name: input.name }, include: companyInclude });
  if (!candidates.length) await verifyPassword(input.password, await dummyHash);

  const matches = [];
  let wrongRole = false;
  for (const candidate of candidates) {
   const valid = await verifyPassword(input.password, candidate.passwordHash);
   if (!valid || !accountAvailable(candidate)) continue;
   if (input.role && input.role !== candidate.perfil) wrongRole = true;
   else matches.push(candidate);
  }
  if (matches.length > 1) throw fail(401, 'Não foi possível identificar a conta. Fale com a administração para diferenciar os nomes cadastrados.');
  if (!matches.length && wrongRole) throw fail(403,'O perfil selecionado não corresponde ao desta conta. Confira como deseja entrar.');
  if (!matches.length) throw fail(401,'Nome ou senha inválidos.');
  const [user] = matches;
  res.json(await session(res,user));
 });
 app.post('/api/auth/register', (_req, _res) => {
  throw fail(403, 'O cadastro de contas é exclusivo da administração da plataforma.');
 });
 app.post('/api/auth/logout',(_req,res)=>{res.clearCookie('pg_session',cookie);res.status(204).end();});
 app.use('/api',async(req,_res,next)=>{
  let payload;
  try { ({payload}=await jwtVerify(req.cookies.pg_session??'',key,{algorithms:['HS256'],issuer:'pg-pinturas',audience:'pg-app'})); }
  catch { throw fail(401,'Entre para continuar.'); }
  const user=await db.usuario.findUnique({where:{id:payload.sub},include:companyInclude});
  if (!accountAvailable(user) || payload.version !== user.sessionVersion) throw fail(401,'Entre para continuar.');
  req.user=user;next();
 });
 app.get('/api/auth/me',(req,res)=>res.json(publicUser(req.user)));
 app.post('/api/auth/change-password', limiter, async (req, res) => {
  const user = req.user;
  const newPassword = user.perfil === 'SUPERADMIN' ? superadminPassword : operationalPassword;
  const { currentPassword, password } = z.strictObject({ currentPassword: existingPassword, password: newPassword }).parse(req.body);
  if (!await verifyPassword(currentPassword, user.passwordHash)) throw fail(403, 'Senha atual incorreta.');
  if (password === currentPassword) throw fail(400, 'Escolha uma senha diferente da atual.');
  const passwordHash = await hashPassword(password);
  const updated = await transaction(db, async tx => {
   const changed = await tx.usuario.updateMany({
    where: { id: user.id, sessionVersion: user.sessionVersion, deleteUserDate: null },
    data: { passwordHash, sessionVersion: { increment: 1 } },
   });
   if (changed.count !== 1) throw fail(401, 'Entre novamente para continuar.');
   const account = await tx.usuario.findUnique({ where: { id: user.id }, include: companyInclude });
   if (!accountAvailable(account)) throw fail(401, 'Entre novamente para continuar.');
   await audit(tx, user.id, user.empresaId, 'SENHA_PROPRIA_ALTERADA', user.id);
   return account;
  });
  res.json(await session(res, updated));
 });
 app.patch('/api/auth/me', async (req, res) => {
  const input = z.strictObject({ name: z.string().trim().min(1).max(191) }).parse(req.body);
  const user = await transaction(db, async tx => {
   const current = await tx.usuario.findUnique({ where: { id: req.user.id }, include: companyInclude });
   if (!accountAvailable(current) || current.sessionVersion !== req.user.sessionVersion) {
    throw fail(401, 'Entre novamente para continuar.');
   }
   const updated = await tx.usuario.update({ where: { id: current.id }, data: input, include: companyInclude });
   if (current.perfil === 'SUPERADMIN') await audit(tx, current.id, null, 'PERFIL_PROPRIO_ALTERADO', current.id);
   return updated;
  });
  res.json(publicUser(user));
 });

 registerPlatformRoutes(app, db);
 for (const prefix of ['/api/users', '/api/projects', '/api/financial']) {
  app.use(prefix, (req, _res, next) => {
   if (req.user.perfil === 'SUPERADMIN') throw fail(403, 'Use o suporte auditado da plataforma.');
   next();
  });
 }
 app.get('/api/users/sellers', async (req, res) => {
  res.json(await db.usuario.findMany({
   where: {
    empresaId: req.user.empresaId, perfil:'VENDEDOR', deleteUserDate:null,
    ...(req.user.perfil === 'VENDEDOR' ? { id: req.user.id } : {}),
   },
   select: { id:true, name:true }, orderBy: { name:'asc' },
  }));
 });
 app.get('/api/financial/summary', async (req, res) => {
  if (req.user.perfil !== 'ADMINISTRADOR') throw fail(403, 'Sem permissão para consultar o consolidado financeiro.');
  res.json(await createFinancialService(db, req.user.empresaId).summary());
 });
 app.get('/api/financial/home-summary', async (req, res) => {
  if (req.user.perfil !== 'ADMINISTRADOR') throw fail(403, 'Sem permissão para consultar o consolidado financeiro.');
  res.json(await createFinancialService(db, req.user.empresaId).homeSummary());
 });
 app.get('/api/financial/sellers', async (req, res) => {
  if (req.user.perfil !== 'ADMINISTRADOR') throw fail(403, 'Sem permissão para consultar resultados de outros vendedores.');
  res.json(await createFinancialService(db, req.user.empresaId).sellers());
 });
 app.patch('/api/financial/sellers/:id/goal', async (req, res) => {
  if (req.user.perfil !== 'ADMINISTRADOR') throw fail(403, 'Sem permissão para editar metas de vendedores.');
  const goal = z.string().regex(/^\d{1,12}\.\d{2}$/)
   .refine(value => Number(value) > 0, 'Informe uma meta maior que zero.').parse(req.body?.goal);
  const result = await db.usuario.updateMany({
   where: { id: req.params.id, empresaId: req.user.empresaId, perfil: 'VENDEDOR', deleteUserDate: null },
   data: { metaMensal: goal },
  });
  if (result.count !== 1) throw fail(404, 'Vendedor não encontrado.');
  res.json({ monthlyGoal: goal });
 });
 app.get('/api/financial/me', async (req, res) => {
  if (req.user.perfil !== 'VENDEDOR') throw fail(403, 'Este resultado é exclusivo do perfil vendedor.');
  res.json(await createFinancialService(db, req.user.empresaId).seller(req.user));
 });
 const inScope = user => ({ empresaId: user.empresaId, deleteObraDate: null, ...projectAccess(user) });
 const projectInclude = { vendedor: { select: { name: true } } };
 const recordAccess = (tx, usuarioId, obraId) => tx.$executeRaw`
  INSERT INTO AcessoObra (usuarioId, obraId, acessadaEm)
  VALUES (${usuarioId}, ${obraId}, CURRENT_TIMESTAMP(3))
  ON DUPLICATE KEY UPDATE acessadaEm = CURRENT_TIMESTAMP(3)
 `;
 app.get('/api/projects', async (req, res) => {
  const projects = await db.obra.findMany({ where: inScope(req.user), include: projectInclude, orderBy: { createdDate:'desc' } });
  res.json(projects.map(projectView));
 });
 app.get('/api/projects/recent', async (req, res) => {
  const accesses = await db.acessoObra.findMany({
   where: { usuarioId: req.user.id, obra: inScope(req.user) },
   select: { obraId: true },
   orderBy: [{ acessadaEm: 'desc' }, { obraId: 'desc' }],
   take: 4,
  });
  res.json(accesses.map(access => access.obraId));
 });
 app.post('/api/projects/:id/access', async (req, res) => {
  const project = await db.obra.findFirst({
   where: { id: req.params.id, ...inScope(req.user) },
   select: { id: true },
  });
  if (!project) throw fail(404, 'Obra não encontrada.');
  await recordAccess(db, req.user.id, project.id);
  res.sendStatus(204);
 });

 const writeProject = (req, operation) => transaction(db, async tx => {
  const user = await tx.usuario.findUnique({ where: { id: req.user.id }, include: companyInclude });
  if (!accountAvailable(user) || user.sessionVersion !== req.user.sessionVersion) {
   throw fail(401, 'Entre novamente para continuar.');
  }
  const project = projectSchema.parse(req.body);
  if (user.perfil === 'VENDEDOR' && project.sellerId && project.sellerId !== user.id) {
   throw fail(403, 'Selecione seu próprio usuário como vendedor.');
  }
  if (project.sellerId && !await tx.usuario.findFirst({
   where: { id: project.sellerId, empresaId: user.empresaId, perfil:'VENDEDOR', deleteUserDate:null },
   select: { id: true },
  })) throw fail(400, 'Vendedor inválido ou inativo.');
  const saved = await operation(tx, user, project);
  await recordAccess(tx, user.id, saved.id);
  return saved;
 });
 app.post('/api/projects', async (req, res) => {
  const saved = await writeProject(req, (tx, user, project) => tx.obra.create({
   data: { ...projectData(project), empresaId: user.empresaId, usuarioId: user.id, vendedorId: user.perfil === 'VENDEDOR' ? user.id : project.sellerId }, include: projectInclude,
  }));
  res.status(201).json(projectView(saved));
 });
 app.patch('/api/projects/:id/status', async (req, res) => {
  const status = projectStatusSchema.parse(req.body?.status);
  const saved = await transaction(db, async tx => {
   const where = { id: req.params.id, ...inScope(req.user) };
   const result = await tx.obra.updateMany({ where, data: projectStatusData(status) });
   if (result.count !== 1) throw fail(404, 'Obra não encontrada.');
   await recordAccess(tx, req.user.id, req.params.id);
   return tx.obra.findFirst({ where, include: projectInclude });
  });
  res.json(projectView(saved));
 });
 app.put('/api/projects/:id', async (req, res) => {
  const saved = await writeProject(req, async (tx, user, project) => {
   if (!project.updatedAt) throw fail(400, 'Versão da obra não informada.');
   const where = { id: req.params.id, ...inScope(user) };
   if (!await tx.obra.findFirst({ where, select: { id: true } })) throw fail(404, 'Obra não encontrada.');
   const result = await tx.obra.updateMany({ where: { ...where, updatedDate: new Date(project.updatedAt) }, data: projectData(project) });
   if (result.count !== 1) throw fail(409, 'Esta obra foi alterada. Recarregue antes de salvar.');
   return tx.obra.findFirst({ where: { id: req.params.id, empresaId: user.empresaId }, include: projectInclude });
  });
  res.json(projectView(saved));
 });
 app.use('/api',(_req,res)=>res.status(404).json({error:'Rota não encontrada.'}));
 app.use((err,_req,res,_next)=>{
  if (err instanceof z.ZodError) {
   const labels = {value:'Valor total da obra',name:'Nome da obra',client:'Cliente',phone:'Telefone',cep:'CEP',city:'Cidade',street:'Rua',number:'Número',district:'Bairro',start:'Data de início',end:'Previsão de término',due:'Vencimento',material:'Custo de material',labor:'Custo de mão de obra',additionalCosts:'Outros custos',description:'Descrição',installments:'Parcelas',sellerId:'Vendedor',painter:'Pintor responsável',notes:'Observações',commission:'Tipo de comissão',paymentMethod:'Forma de pagamento'};
   return res.status(400).json({error:'Confira os dados: '+err.issues.map(i=>i.path.map(part=>labels[part]??part).join(' / ')+': '+i.message).join('; ')});
  }
  if (err.code==='P2034') return res.status(409).json({error:'Outra operação alterou os dados. Atualize e tente novamente.'});
  if (err.code==='P2002') return res.status(409).json({error:'Este cadastro j? existe.'});
  if (err.status && err.status<500) return res.status(err.status).json({error:err.status===413?'Requisição muito grande.':err.type==='entity.parse.failed'?'JSON inválido.':err.message});
  console.error('Falha na API:',err.code??err.name);
  res.status(503).json({error:'Não foi possível acessar o banco. Tente novamente em instantes.'});
 });
 return app;
}
