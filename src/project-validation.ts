import type { ProjectRecord } from './project-model';

export const projectTextLimits = { name: 191, client: 191, city: 150, street: 200, number: 50, district: 150, painter: 150, notes: 10000 };
export const validCost = (value: number) => Number.isFinite(value) && value >= 0 && value <= 999999999999.99 && Math.abs(value * 100 - Math.round(value * 100)) < .01;
export const sumCosts = (values: number[]) => values.reduce((sum, value) => sum + Math.round(value * 100), 0) / 100;
const validDate = (value: string) => !value || (/^\d{4}-\d{2}-\d{2}$/.test(value) && Number(value.slice(0, 4)) >= 1000 && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value);

export function validateProjectStep(project: Omit<ProjectRecord, 'id'>, step: number): string {
 if (step === 1) {
  if (!project.client.trim() || project.client.trim().length > 191) return 'Informe o nome do cliente com até 191 caracteres.';
  if (!/^\d{10}$/.test(project.phone)) return 'Informe 2 dígitos de DDD e 8 dígitos de telefone (10 números no total).';
 }
 if (step === 2) {
  if (!project.name.trim()) return 'Informe o nome da obra.';
  if (!/^(\d{8})?$/.test(project.cep.replace(/\D/g, ''))) return 'Informe um CEP com 8 números ou deixe o campo vazio.';
  if (![project.start, project.end].every(validDate)) return 'Confira as datas de início e previsão de término.';
  if (project.start && project.end && project.end < project.start) return 'O término deve ser posterior ou igual ao início.';
 }
 if (step === 2 || step === 4) {
  for (const [field, limit] of Object.entries(projectTextLimits)) {
   if (String(project[field as keyof typeof project]).trim().length > limit) return `O campo ${field} deve ter até ${limit} caracteres.`;
  }
 }
 if (step === 3) {
  if (project.valueInformed !== false && project.value !== null && (!validCost(project.value) || project.value <= 0)) return 'Informe um valor total maior que zero e com até duas casas decimais ou deixe o campo em branco.';
  if (![project.material, project.labor].every(validCost)) return 'Custos devem ser positivos ou zero, com até duas casas decimais e no máximo R$ 999.999.999.999,99.';
  if (!Number.isInteger(project.installments) || project.installments < 1 || project.installments > 2147483647) return 'Informe uma quantidade inteira de parcelas entre 1 e 2.147.483.647.';
  if (!validDate(project.due)) return 'Informe uma data de vencimento válida.';
  if ((project.additionalCosts?.length ?? 0) > 200) return 'Adicione no máximo 200 custos adicionais.';
  if (project.additionalCosts?.some(cost => !cost.description.trim() || cost.description.trim().length > 255 || !validCost(cost.value) || cost.value <= 0)) return 'Confira os custos adicionais: descrição com até 255 caracteres e valor positivo com até duas casas decimais.';
 }
 return '';
}

export function normalizeProject(project: ProjectRecord): ProjectRecord {
 const result = { ...project, phone: project.phone.replace(/\D/g, ''), cep: project.cep.replace(/\D/g, '') };
 for (const field of Object.keys(projectTextLimits) as (keyof typeof projectTextLimits)[]) result[field] = result[field].trim();
 result.additionalCosts = (project.additionalCosts ?? []).map(cost => ({ ...cost, description: cost.description.trim() }));
 result.other = sumCosts(result.additionalCosts.map(cost => cost.value));
 return result;
}
