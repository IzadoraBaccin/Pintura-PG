import { audit, email, superadminPassword, transaction } from './access.js';
import { hashPassword } from './passwords.js';
import { z } from 'zod';

const inputSchema = z.strictObject({
 name: z.string().trim().min(1).max(191),
 email,
 password: superadminPassword,
});

export async function provisionSuperadmin(db, input) {
 const { name, email: login, password } = inputSchema.parse(input);
 const passwordHash = await hashPassword(password);
 return transaction(db, async tx => {
  if (await tx.usuario.findFirst({ where: { perfil: 'SUPERADMIN' }, select: { id: true } })) {
   throw new Error('Já existe uma conta SUPERADMIN.');
  }
  const user = await tx.usuario.create({
   data: { name, email: login, passwordHash, perfil: 'SUPERADMIN', empresaId: null },
   select: { id: true },
  });
  await audit(tx, user.id, null, 'SUPERADMIN_PROVISIONADA', user.id);
  return user;
 });
}
