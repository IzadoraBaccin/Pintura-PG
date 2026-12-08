import { calculateProjectFinanceCents } from '../src/project-finance.js';
import { projectFinanceInput } from './projects.js';

const selection = {
 vendedorId: true,
 valorObra: true,
 custoMaterial: true,
 custoMaoObra: true,
 outrosCustos: true,
 quantidadeParcelas: true,
};

const emptyTotals = () => ({
 projectCount: 0, missingGrossCount: 0, unassignedCount: 0, lossCount: 0,
 gross: 0n, material: 0n, labor: 0n, additionalCosts: 0n,
 operatingCosts: 0n, contourFee: 0n, expenses: 0n, profit: 0n,
});

function addProject(totals, project) {
 const finance = calculateProjectFinanceCents(projectFinanceInput(project));
 totals.projectCount++;
 if (project.vendedorId === null) totals.unassignedCount++;
 totals.material += finance.material;
 totals.labor += finance.labor;
 totals.additionalCosts += finance.otherCosts;
 totals.operatingCosts += finance.totalCosts;
 totals.expenses += finance.totalExpenses ?? finance.totalCosts;

 if (!finance.valueInformed) {
  totals.missingGrossCount++;
  return;
 }
 totals.gross += finance.totalValue;
 totals.contourFee += finance.contourFee;
 totals.profit += finance.grossProfit;
 if (finance.grossProfit < 0n) totals.lossCount++;
}

function decimal(cents) {
 const magnitude = (cents < 0n ? -cents : cents).toString().padStart(3, '0');
 return (cents < 0n ? '-' : '') + magnitude.slice(0, -2) + '.' + magnitude.slice(-2);
}

function totalsView(totals) {
 const { gross, material, labor, additionalCosts, operatingCosts, contourFee, expenses, profit, ...counts } = totals;
 const hasGross = counts.projectCount > counts.missingGrossCount;
 return {
  ...counts,
  gross: hasGross ? decimal(gross) : null,
  material: decimal(material),
  labor: decimal(labor),
  additionalCosts: decimal(additionalCosts),
  operatingCosts: decimal(operatingCosts),
  contourFee: hasGross ? decimal(contourFee) : null,
  expenses: decimal(expenses),
  profit: hasGross ? decimal(profit) : null,
 };
}

export function aggregateFinancialProjects(projects) {
 const totals = emptyTotals();
 for (const project of projects) addProject(totals, project);
 return totalsView(totals);
}

export function createFinancialService(db, empresaId) {
 if (!empresaId) throw new Error('Empresa obrigatória para consultas financeiras.');
 const findProjects = (scope = {}, select = selection) => db.obra.findMany({
  where: { ...scope, empresaId, deleteObraDate: null },
  select,
 });
 return {
  async summary() {
   return aggregateFinancialProjects(await findProjects());
  },
  async homeSummary() {
   const projects = await findProjects({}, {
    ...selection,
    situacao: true,
    vendedor: { select: { empresaId: true, perfil: true } },
   });
   const sellerProjects = projects.filter(project =>
    project.vendedor?.empresaId === empresaId && project.vendedor.perfil === 'VENDEDOR',
   );
   const sellerTotals = aggregateFinancialProjects(sellerProjects);
   return {
    ...aggregateFinancialProjects(projects),
    gross: sellerTotals.gross,
    expenses: sellerTotals.expenses,
    profit: sellerTotals.profit,
    ongoingProjects: sellerProjects.filter(project => project.situacao === 'EM_ANDAMENTO').length,
   };
  },
  async sellers() {
   const [sellers, projects] = await Promise.all([
    db.usuario.findMany({
     where: { empresaId, perfil: 'VENDEDOR', deleteUserDate: null },
     select: { id: true, name: true, metaMensal: true },
     orderBy: [{ name: 'asc' }, { id: 'asc' }],
    }),
    findProjects(),
   ]);
   const groups = new Map(sellers.map(seller => [seller.id, emptyTotals()]));
   const unassigned = emptyTotals();
   for (const project of projects) {
    const group = project.vendedorId === null ? unassigned : groups.get(project.vendedorId);
    if (group) addProject(group, project);
   }
   return {
    sellers: sellers.map(({ id, name, metaMensal }) => ({ id, name, monthlyGoal: metaMensal?.toFixed(2) ?? null, totals: totalsView(groups.get(id)) })),
    unassigned: totalsView(unassigned),
   };
  },
  async seller({ id, name }) {
   const projects = await findProjects({ vendedorId: id });
   return { id, name, totals: aggregateFinancialProjects(projects) };
  },
 };
}
