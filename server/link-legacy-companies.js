import { PrismaClient } from '@prisma/client';
import { linkLegacyCompanies } from './legacy-companies.js';

if (process.env.PG_PLATFORM_LINK_LEGACY !== 'authorized' || !process.env.DATABASE_URL || process.stdin.isTTY) {
 console.error('Vínculo inicial exige autorização operacional, DATABASE_URL e mapeamento JSON via stdin.');
 process.exitCode = 1;
} else {
 const db = new PrismaClient();
 try {
  let input = '';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) {
   input += chunk;
   if (input.length > 2_000_000) throw new Error('Mapeamento excedeu o limite.');
  }
  console.log(JSON.stringify(await linkLegacyCompanies(db, JSON.parse(input))));
 } catch {
  console.error('Vínculo inicial recusado. Revise a cobertura do mapeamento, as relações e o estado do banco.');
  process.exitCode = 1;
 } finally {
  await db.$disconnect();
 }
}
