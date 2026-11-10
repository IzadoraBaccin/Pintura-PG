import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import express from 'express';
import path from 'node:path';
import { createApp } from './app.js';
if (!process.env.DATABASE_URL) throw new Error('Configure DATABASE_URL no arquivo .env.');
const db=new PrismaClient();
const production=process.env.NODE_ENV==='production';
const app=createApp(db,{secret:process.env.SESSION_SECRET,origin:process.env.APP_ORIGIN??'http://localhost:5173',production});
if (production) {
 app.use(express.static(path.resolve('dist')));
 app.get('/{*path}',(_req,res)=>res.sendFile(path.resolve('dist/index.html')));
}
await db.$connect();
const server=app.listen(Number(process.env.PORT??3001),'127.0.0.1',()=>console.log('API PG Pinturas disponível na porta '+(process.env.PORT??3001)));
for (const signal of ['SIGINT','SIGTERM']) process.on(signal,()=>server.close(async()=>{await db.$disconnect();process.exit(0);}));
