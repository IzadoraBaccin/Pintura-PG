import express from 'express';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import { SignJWT, jwtVerify } from 'jose';
import { z } from 'zod';
import { hashPassword, verifyPassword } from './passwords.js';
import { projectSchema, projectData, projectView, projectAccess } from './projects.js';
const credentials = z.object({ email:z.string().trim().email().max(191).transform(v=>v.toLowerCase()), password:z.string().min(8).max(128) });
const registration = credentials.extend({name:z.string().trim().min(1).max(191)});
const loginCredentials = credentials.extend({role:z.enum(['VENDEDOR','ADMINISTRADOR']).optional()});
const publicUser = u => ({id:u.id,name:u.name,email:u.email,role:u.perfil,photo:u.photoUrl??''});
const fail = (status,message) => Object.assign(new Error(message),{status});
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
  const token=await new SignJWT({}).setProtectedHeader({alg:'HS256'}).setSubject(user.id).setIssuedAt().setExpirationTime('8h').setIssuer('pg-pinturas').setAudience('pg-app').sign(key);
  res.cookie('pg_session',token,{...cookie,maxAge:8*60*60*1000});
  return publicUser(user);
 }
 app.get('/api/health',async (_req,res)=>{await db.$queryRaw`SELECT 1`;res.json({status:'ok'});});
 app.post('/api/auth/login',limiter,async(req,res)=>{
  const input=loginCredentials.parse(req.body);
  const user=await db.usuario.findUnique({where:{email:input.email}});
  // Mesmo trabalho de hash para contas inexistentes ou desativadas.
  const hash=user?.passwordHash ?? await dummyHash;
  const valid=await verifyPassword(input.password,hash);
  if (!user || user.deleteUserDate || !valid) throw fail(401,'E-mail ou senha inválidos.');
  if (input.role && input.role !== user.perfil) throw fail(403,'O perfil selecionado não corresponde ao desta conta. Confira como deseja entrar.');
  res.json(await session(res,user));
 });
 app.post('/api/auth/register',limiter,async(req,res)=>{
  const input=registration.parse(req.body);
  const user=await db.usuario.create({data:{name:input.name,email:input.email,passwordHash:await hashPassword(input.password),perfil:'VENDEDOR'}});
  res.status(201).json(await session(res,user));
 });
 app.post('/api/auth/logout',(_req,res)=>{res.clearCookie('pg_session',cookie);res.status(204).end();});
 app.use('/api',async(req,_res,next)=>{
  let payload;
  try { ({payload}=await jwtVerify(req.cookies.pg_session??'',key,{algorithms:['HS256'],issuer:'pg-pinturas',audience:'pg-app'})); }
  catch { throw fail(401,'Entre para continuar.'); }
  const user=await db.usuario.findUnique({where:{id:payload.sub}});
  if (!user || user.deleteUserDate) throw fail(401,'Entre para continuar.');
  req.user=user;next();
 });
 app.get('/api/auth/me',(req,res)=>res.json(publicUser(req.user)));
 app.patch('/api/auth/me',async(req,res)=>{
  const input=z.object({name:z.string().trim().min(1).max(191)}).parse(req.body);
  const user=await db.usuario.update({where:{id:req.user.id},data:input});
  res.json(publicUser(user));
 });
 app.get('/api/users/sellers',async(_req,res)=>res.json(await db.usuario.findMany({where:{perfil:'VENDEDOR',deleteUserDate:null},select:{id:true,name:true},orderBy:{name:'asc'}})));
 app.get('/api/projects',async(req,res)=>res.json((await db.obra.findMany({where:{deleteObraDate:null,...projectAccess(req.user)},include:{vendedor:{select:{name:true}}},orderBy:{createdDate:'desc'}})).map(projectView)));
 async function validateSeller(p) {
  if (p.sellerId && !await db.usuario.findFirst({where:{id:p.sellerId,perfil:'VENDEDOR',deleteUserDate:null}})) throw fail(400,'Vendedor inválido ou inativo.');
 }
 app.post('/api/projects',async(req,res)=>{
  const p=projectSchema.parse(req.body);await validateSeller(p);
  if (req.user.perfil==='VENDEDOR' && p.sellerId && p.sellerId!==req.user.id) throw fail(403,'Selecione seu próprio usuário como vendedor.');
  const saved=await db.obra.create({data:{...projectData(p),usuarioId:req.user.id},include:{vendedor:{select:{name:true}}}});
  res.status(201).json(projectView(saved));
 });
 app.put('/api/projects/:id',async(req,res)=>{
  const p=projectSchema.parse(req.body);await validateSeller(p);
  if (!p.updatedAt) throw fail(400,'Versão da obra não informada.');
  if (req.user.perfil==='VENDEDOR' && p.sellerId && p.sellerId!==req.user.id) throw fail(403,'Selecione seu próprio usuário como vendedor.');
  const saved=await db.$transaction(async tx=>{
   const where={id:req.params.id,deleteObraDate:null,...projectAccess(req.user)};
   if (!await tx.obra.findFirst({where})) throw fail(404,'Obra não encontrada.');
   const result=await tx.obra.updateMany({where:{...where,updatedDate:new Date(p.updatedAt)},data:projectData(p)});
   if (result.count!==1) throw fail(409,'Esta obra foi alterada. Recarregue antes de salvar.');
   return tx.obra.findUnique({where:{id:req.params.id},include:{vendedor:{select:{name:true}}}});
  });
  res.json(projectView(saved));
 });
 app.use('/api',(_req,res)=>res.status(404).json({error:'Rota não encontrada.'}));
 app.use((err,_req,res,_next)=>{
  if (err instanceof z.ZodError) {
   const labels = {netProfit:'Lucro líquido',value:'Valor total da obra',name:'Nome da obra',client:'Cliente',phone:'Telefone',cep:'CEP',city:'Cidade',street:'Rua',number:'Número',district:'Bairro',start:'Data de início',end:'Previsão de término',due:'Vencimento',material:'Custo de material',labor:'Custo de mão de obra',additionalCosts:'Outros custos',description:'Descrição',installments:'Parcelas',sellerId:'Vendedor',painter:'Pintor responsável',notes:'Observações',commission:'Tipo de comissão',paymentMethod:'Forma de pagamento'};
   return res.status(400).json({error:'Confira os dados: '+err.issues.map(i=>i.path.map(part=>labels[part]??part).join(' / ')+': '+i.message).join('; ')});
  }
  if (err.code==='P2002') return res.status(409).json({error:'Este cadastro j? existe.'});
  if (err.status && err.status<500) return res.status(err.status).json({error:err.status===413?'Requisição muito grande.':err.type==='entity.parse.failed'?'JSON inválido.':err.message});
  console.error('Falha na API:',err.code??err.name);
  res.status(503).json({error:'Não foi possível acessar o banco. Tente novamente em instantes.'});
 });
 return app;
}
