import { PrismaClient } from '@prisma/client';
import { provisionSuperadmin } from './provision-superadmin.js';

if (process.env.PG_PLATFORM_PROVISION !== 'authorized' || !process.env.DATABASE_URL || process.stdin.isTTY) {
 console.error('Provisionamento exige autorização operacional, DATABASE_URL e JSON via stdin protegido.');
 process.exitCode = 1;
} else {
 const db = new PrismaClient();
 try {
  let input = '';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) {
   input += chunk;
   if (input.length > 4096) throw new Error('Entrada excedeu o limite.');
  }
  const owner = await provisionSuperadmin(db, JSON.parse(input));
  console.log('SUPERADMIN provisionada. ID: ' + owner.id);
 } catch {
  console.error('Provisionamento recusado. Confira pré-requisitos, credencial e unicidade da conta.');
  process.exitCode = 1;
 } finally {
  await db.$disconnect();
 }
}
