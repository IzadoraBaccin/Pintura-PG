
import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from './app.js';
import { hashPassword, verifyPassword } from './passwords.js';
import { projectSchema, projectData, projectView } from './projects.js';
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
test('API autentica, protege sessão, aplica autorização e não expõe senha',async t=>{
 let user={id:'seller-1',name:'Vendedor',email:'teste@example.com',perfil:'VENDEDOR',passwordHash:await hashPassword('SenhaABC123'),deleteUserDate:null};
 let listed,created,conflict=false;
 const db={usuario:{findUnique:async()=>user,create:async({data})=>{assert.equal(data.perfil,'VENDEDOR');return {...user,...data};},findFirst:async()=>({id:'seller-2'})},obra:{
 findMany:async({where})=>{listed=where;return [];},
 create:async({data})=>{created=data;return {id:'obra-1',...data,vendedor:null,updatedDate:new Date()};},
 findFirst:async()=>({id:'obra-1'}),updateMany:async()=>({count:conflict?0:1}),findUnique:async()=>({id:'obra-1',...created,vendedor:null,updatedDate:new Date()})},$transaction:async fn=>fn(db)};
 const app=createApp(db,{secret:'x'.repeat(48),origin:'http://localhost:5173'});
 const server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));t.after(()=>new Promise(resolve=>server.close(resolve)));
 const url='http://127.0.0.1:'+server.address().port;let cookie='';
 const send=(path,method='GET',body,origin='http://localhost:5173')=>fetch(url+'/api'+path,{method,headers:{origin,'Content-Type':'application/json',cookie},body:body===undefined?undefined:JSON.stringify(body)});
 assert.equal((await send('/projects')).status,401);
 assert.equal((await send('/auth/login','POST',{email:user.email,password:'errada123'})).status,401);
 const wrongRole=await send('/auth/login','POST',{email:user.email,password:'SenhaABC123',role:'ADMINISTRADOR'});
 assert.equal(wrongRole.status,403);
 assert.equal(wrongRole.headers.get('set-cookie'),null);
 assert.equal((await send('/auth/login','POST',{email:user.email,password:'SenhaABC123',role:'INVALID'})).status,400);
 assert.equal((await send('/auth/login','POST',{email:user.email,password:'SenhaABC123'},'https://outro.example')).status,403);
 let response=await send('/auth/login','POST',{email:user.email,password:'SenhaABC123',role:'VENDEDOR'});assert.equal(response.status,200);assert.equal((await response.json()).passwordHash,undefined);
 assert.match(response.headers.get('set-cookie'),/HttpOnly/);cookie=response.headers.get('set-cookie').split(';')[0];
 assert.equal((await send('/auth/me')).status,200);
 assert.equal((await send('/projects')).status,200);assert.deepEqual(listed.OR,[{usuarioId:'seller-1'},{vendedorId:'seller-1'}]);
 response=await send('/projects','POST',{...input,usuarioId:'forged'});assert.equal(response.status,201);assert.equal(created.usuarioId,'seller-1');let project=await response.json();assert.equal(project.other,0.3);
 assert.equal((await send('/projects','POST',{...input,sellerId:'seller-2'})).status,403);
 assert.equal((await send('/projects/obra-1','PUT',input)).status,400);
 conflict=true;assert.equal((await send('/projects/obra-1','PUT',{...input,updatedAt:project.updatedAt})).status,409);
 user={...user,perfil:'ADMINISTRADOR'};assert.equal((await send('/projects')).status,200);assert.equal(listed.OR,undefined);
 response=await send('/auth/login','POST',{email:user.email,password:'SenhaABC123',role:'ADMINISTRADOR'});
 assert.equal(response.status,200);assert.equal((await response.json()).role,'ADMINISTRADOR');
 assert.equal((await send('/auth/login','POST',{email:user.email,password:'SenhaABC123',role:'VENDEDOR'})).status,403);
 response=await send('/auth/register','POST',{name:'Novo',email:'novo@example.com',password:'NovaSenha123',perfil:'ADMINISTRADOR'});assert.equal(response.status,201);assert.equal((await response.json()).role,'VENDEDOR');
 user={...user,deleteUserDate:new Date()};assert.equal((await send('/projects')).status,401);
 response=await send('/auth/logout','POST');assert.equal(response.status,204);assert.match(response.headers.get('set-cookie'),/Expires=Thu, 01 Jan 1970/);
});
