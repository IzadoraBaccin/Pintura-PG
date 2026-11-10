import { z } from 'zod';
const text = max => z.string().trim().max(max);
const optional = max => text(max).default('');
const decimal = z.union([z.number().finite(), z.string()]).transform(String)
 .refine(v => /^\d{1,12}(\.\d{1,2})?$/.test(v), 'Valor deve ser positivo ou zero, com até duas casas decimais.');
const signedDecimal = z.union([z.number().finite(), z.string()]).transform(String)
 .refine(v => /^-?\d{1,12}(\.\d{1,2})?$/.test(v), 'Informe um valor com até duas casas decimais.');
const date = z.string().refine(v => v === '' || (/^\d{4}-\d{2}-\d{2}$/.test(v) && Number(v.slice(0,4)) >= 1000 && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0,10) === v), 'Data inválida').default('');
export const projectSchema = z.object({
 name: text(191).min(1), client: text(191).min(1),
 phone: z.string().regex(/^[\d\s()+.-]+$/, 'Use somente números e a máscara do telefone.').transform(v => v.replace(/\D/g, '')).pipe(z.string().regex(/^\d{10,11}$/, 'Informe telefone com DDD (10 ou 11 números).')),
 cep: z.string().regex(/^[\d\s.-]*$/, 'Use somente números e a máscara do CEP.').default('').transform(v => v.replace(/\D/g, '')).pipe(z.string().regex(/^(\d{8})?$/, 'Informe 8 números ou deixe vazio.')),
 city: optional(150), street: optional(200), number: optional(50), district: optional(150),
 start: date, end: date, due: date, material: decimal, labor: decimal,
 value: decimal.nullable().default(null),
 netProfit: signedDecimal.nullable().default(null),
 additionalCosts: z.array(z.object({ id: text(191).min(1), description: text(255).min(1), value: decimal.refine(v => Number(v) > 0, 'Valor deve ser maior que zero') })).max(200).default([]),
 installments: z.number().int().min(1).max(2147483647),
 paymentMethod: z.enum(['Pix','Transferência','Boleto','Cartão','Dinheiro']),
 sellerId: z.string().max(191).nullable().default(null), painter: optional(150), notes: optional(10000),
 commission: z.enum(['captada','repassada']),
 updatedAt: z.string().datetime().optional(),
 photos: z.array(z.string().max(1_400_000).regex(/^data:image\/jpeg;base64,(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/).refine(value => Buffer.from(value.split(',')[1] ?? '', 'base64').subarray(0, 3).equals(Buffer.from([255, 216, 255])), 'Foto JPEG inválida.')).max(5).optional(),
}).refine(v => !v.start || !v.end || v.end >= v.start, {message:'Término anterior ao início', path:['end']})
 .refine(v => new Set(v.additionalCosts.map(c => c.id)).size === v.additionalCosts.length, {message:'IDs de custos repetidos', path:['additionalCosts']});
const payment = { Pix:'PIX', 'Transferência':'TRANSFERENCIA', Boleto:'BOLETO', 'Cartão':'CARTAO', Dinheiro:'DINHEIRO' };
const nullText = v => v || null;
const calendar = v => v ? new Date(v + 'T00:00:00.000Z') : null;
export function projectData(p) {
 return { ...(p.photos === undefined ? {} : {fotos:p.photos}), lucroLiquido:p.netProfit, valorObra:p.value, nomeObra:p.name, nomeCliente:p.client, telefoneCliente:p.phone, cep:nullText(p.cep), cidade:nullText(p.city), rua:nullText(p.street), numeroImovel:nullText(p.number), bairro:nullText(p.district), dataInicio:calendar(p.start), previsaoTermino:calendar(p.end), dataVencimento:calendar(p.due), custoMaterial:p.material, custoMaoObra:p.labor, outrosCustos:p.additionalCosts.map(c=>({id:c.id,descricao:c.description,valor:c.value.split('.')[0]+'.'+(c.value.split('.')[1]??'').padEnd(2,'0')})), quantidadeParcelas:p.installments, formaPagamento:payment[p.paymentMethod], vendedorId:p.sellerId, pintorResponsavel:nullText(p.painter), observacoes:nullText(p.notes), tipoComissao:p.commission.toUpperCase() };
}
export const projectAccess = user => user.perfil === 'ADMINISTRADOR' ? {} : { OR: [{usuarioId:user.id},{vendedorId:user.id}] };
export function projectView(p) {
 const costs = p.outrosCustos.map(c=>({id:c.id,description:c.descricao,value:Number(c.valor)}));
 const cents = p.outrosCustos.reduce((sum,c)=>{
  const [whole, fraction = ''] = String(c.valor).split('.');
  return sum + BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
 }, 0n);
 const day = d => d ? d.toISOString().slice(0,10) : '';
 return {id:p.id,name:p.nomeObra,client:p.nomeCliente,phone:p.telefoneCliente,street:p.rua??'',number:p.numeroImovel??'',district:p.bairro??'',city:p.cidade??'',cep:p.cep??'',start:day(p.dataInicio),end:day(p.previsaoTermino),due:day(p.dataVencimento),status:'Não informado',seller:p.vendedor?.name??'Sem vendedor',sellerId:p.vendedorId,painter:p.pintorResponsavel??'',notes:p.observacoes??'',value:p.valorObra == null ? 0 : Number(p.valorObra),valueInformed:p.valorObra != null,netProfit:p.lucroLiquido == null ? null : Number(p.lucroLiquido),material:Number(p.custoMaterial),labor:Number(p.custoMaoObra),other:Number(cents)/100,additionalCosts:costs,installments:p.quantidadeParcelas,paidInstallments:0,paymentMethod:Object.keys(payment).find(k=>payment[k]===p.formaPagamento),commission:p.tipoComissao.toLowerCase(),photos:p.fotos??[],updatedAt:p.updatedDate.toISOString()};
}
