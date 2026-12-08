import { z } from 'zod';
import { transaction } from './access.js';

const id = z.string().min(1).max(191);
const name = z.string().trim().min(1).max(191);
const mappingSchema = z.strictObject({
 companies: z.array(z.strictObject({
  id, nome: name, nomeExibicao: name, limiteAdmin: z.union([z.literal(1), z.literal(2)]),
 })).min(1),
 users: z.array(z.strictObject({ id, empresaId: id })),
});

export function linkLegacyCompanies(db, input) {
 const { companies, users } = mappingSchema.parse(input);
 const companyById = new Map(companies.map(company => [company.id, company]));
 const userCompany = new Map(users.map(user => [user.id, user.empresaId]));
 if (companyById.size !== companies.length || userCompany.size !== users.length ||
     users.some(user => !companyById.has(user.empresaId))) {
  throw new Error('Mapeamento com IDs duplicados ou empresas desconhecidas.');
 }
 return transaction(db, async tx => {
  if (await tx.empresa.count()) throw new Error('A tabela Empresa precisa estar vazia antes do vínculo inicial.');
  const accounts = await tx.usuario.findMany({
   where: { perfil: { in: ['ADMINISTRADOR', 'VENDEDOR'] } },
   select: { id: true, empresaId: true, perfil: true, deleteUserDate: true, updatedDate: true },
  });
  if (accounts.length !== users.length || accounts.some(user => user.empresaId || !userCompany.has(user.id))) {
   throw new Error('O mapeamento deve cobrir exatamente as contas operacionais sem vínculo.');
  }
  const adminsPerCompany = new Map();
  for (const account of accounts) {
   if (account.perfil !== 'ADMINISTRADOR' || account.deleteUserDate) continue;
   const company = companyById.get(userCompany.get(account.id));
   const total = (adminsPerCompany.get(company.id) ?? 0) + 1;
   if (total > company.limiteAdmin) throw new Error('O mapeamento excede o limite de administradores de uma empresa.');
   adminsPerCompany.set(company.id, total);
  }
  const projects = await tx.obra.findMany({
   select: { id: true, usuarioId: true, vendedorId: true, updatedDate: true, empresaId: true },
  });
  for (const project of projects) {
   const ownerCompany = userCompany.get(project.usuarioId);
   if (project.empresaId || !ownerCompany || (project.vendedorId && userCompany.get(project.vendedorId) !== ownerCompany)) {
    throw new Error('Uma obra possui vínculo ausente ou incompatível com o mapeamento.');
   }
  }
  await tx.empresa.createMany({ data: companies });
  for (const account of accounts) {
   await tx.usuario.update({
    where: { id: account.id },
    data: { empresaId: userCompany.get(account.id), updatedDate: account.updatedDate },
   });
  }
  for (const project of projects) {
   await tx.obra.update({
    where: { id: project.id },
    data: { empresaId: userCompany.get(project.usuarioId), updatedDate: project.updatedDate },
   });
  }
  return { companies: companies.length, users: accounts.length, projects: projects.length };
 });
}
