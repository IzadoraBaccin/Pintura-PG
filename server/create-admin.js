import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { hashPassword } from './passwords.js';
const input=z.object({ADMIN_NAME:z.string().trim().min(1).max(191),ADMIN_EMAIL:z.string().trim().email().max(191).transform(v=>v.toLowerCase()),ADMIN_PASSWORD:z.string().min(8).max(128)}).safeParse(process.env);
if (!input.success) throw new Error('Configure ADMIN_NAME, ADMIN_EMAIL e ADMIN_PASSWORD (mínimo 8 caracteres) no .env.');
const db=new PrismaClient();
try {
 if (await db.usuario.findFirst({where:{perfil:'ADMINISTRADOR'}})) throw new Error('Já existe um administrador. Nenhuma conta foi alterada.');
 await db.usuario.create({data:{name:input.data.ADMIN_NAME,email:input.data.ADMIN_EMAIL,passwordHash:await hashPassword(input.data.ADMIN_PASSWORD),perfil:'ADMINISTRADOR'}});
 console.log('Administrador criado. Remova ADMIN_PASSWORD do .env.');
} finally { await db.$disconnect(); }
