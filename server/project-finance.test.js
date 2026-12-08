import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateProjectFinance, calculateProjectCommission } from '../src/project-finance.js';
import { projectSchema, projectData, projectView } from './projects.js';

test('Contour de 4% compõe as despesas e o lucro no exemplo oficial', () => {
 const finance = calculateProjectFinance({
  value: 20000, material: 4000, labor: 6000,
  additionalCosts: [{value: 200}, {value: 300}], other: 500, installments: 1,
 });
 assert.equal(finance.totalValue, 20000);
 assert.equal(finance.material, 4000);
 assert.equal(finance.labor, 6000);
 assert.equal(finance.otherCosts, 500);
 assert.equal(finance.totalCosts, 10500);
 assert.equal(finance.contourFee, 800);
 assert.equal(finance.totalExpenses, 11300);
 assert.equal(finance.grossProfit, 8700);
});

test('Contour arredonda por obra e preserva prejuízo e ausência de bruto', () => {
 const project = {value: 5000, material: 3000, labor: 2500, additionalCosts: [{value: 500}], installments: 1};
 const loss = calculateProjectFinance(project);
 assert.equal(loss.contourFee, 200);
 assert.equal(loss.totalExpenses, 6200);
 assert.equal(loss.grossProfit, -1200);
 for (const input of [{value: null}, {valueInformed: false}]) {
  const missing = calculateProjectFinance({...project, ...input});
  assert.equal(missing.valueInformed, false);
  assert.equal(missing.totalValue, null);
  assert.equal(missing.totalCosts, 6000);
  assert.equal(missing.contourFee, null);
  assert.equal(missing.totalExpenses, null);
  assert.equal(missing.grossProfit, null);
  assert.equal(missing.installmentValue, null);
 }
 const zero = calculateProjectFinance({...project, value: 0});
 assert.equal(zero.valueInformed, true);
 assert.equal(zero.contourFee, 0);
 assert.equal(zero.totalExpenses, 6000);
 assert.equal(zero.grossProfit, -6000);

 const noCosts = {material: 0, labor: 0, installments: 1};
 assert.equal(calculateProjectFinance({...noCosts, value: '100.12'}).contourFee, 4);
 assert.equal(calculateProjectFinance({...noCosts, value: '100.13'}).contourFee, 4.01);
 const noExpenses = calculateProjectFinance({...noCosts, value: '0.12'});
 assert.equal(noExpenses.totalExpenses, 0);
 assert.equal(noExpenses.grossProfit, 0.12);
});

test('parcelamento preserva o total e concentra sobra de centavos na última parcela', () => {
 const p = {value:'100.00',material:'0.10',labor:'0.20',installments:3,additionalCosts:[{value:'0.10'},{value:'0.20'}]};
 const result = calculateProjectFinance(p);
 assert.equal(result.totalCosts, .6);
 assert.equal(result.grossProfit, 95.4);
 assert.equal(result.installmentValue, 33.33);
 assert.equal(result.lastInstallmentValue, 33.34);
 assert.equal(calculateProjectFinance({...p,installments:1}).lastInstallmentValue,100);
 assert.equal(calculateProjectFinance({...p,valueInformed:false}).grossProfit,null);
 assert.equal(calculateProjectFinance({...p,value:0}).grossProfit,-.6);
});

test('editar ou apagar parcelas não interrompe o cálculo financeiro', () => {
 const project={value:100,material:10,labor:20,additionalCosts:[]};
 for (const installments of [0,'',-1,1.5,NaN,Infinity]) {
  const result=calculateProjectFinance({...project,installments});
  assert.equal(result.totalCosts,30);
  assert.equal(result.installmentValue,null);
  assert.equal(result.lastInstallmentValue,null);
 }
 assert.equal(calculateProjectFinance({...project,installments:2}).installmentValue,50);
});

test('valores e dados de contato são validados antes da gravação', () => {
 const input={name:' Obra A ',client:' Cliente ',phone:'(11) 99999-9999',cep:'12345-678',material:'10.00',labor:'20.00',value:'100.01',netProfit:'55.75',installments:3,paymentMethod:'Pix',commission:'captada'};
 const parsed=projectSchema.parse(input);
 const data=projectData(parsed);
 assert.equal(data.valorObra,'100.01');
 assert.equal(Object.hasOwn(data, 'lucroLiquido'), false);
 assert.equal(Object.hasOwn(parsed, 'netProfit'), false);
 assert.equal(data.nomeObra,'Obra A');
 assert.equal(data.cep,'12345678');
 for(const change of [{value:-1},{value:'10.001'},{value:'1000000000000'},{phone:'abc11999999999'},{cep:'abc12345678'}]) assert.equal(projectSchema.safeParse({...input,...change}).success,false);
 const view=projectView({id:'test',...data,outrosCustos:[{id:'frete',descricao:'Frete',valor:'1.5'}],vendedor:null,updatedDate:new Date()});
 assert.equal(view.other,1.5);
 assert.equal(view.value,100.01);
 assert.equal(view.valueInformed,true);
 assert.equal(view.netProfit,64.51);
 assert.equal(projectView({...data,id:'legacy',valorObra:null,lucroLiquido:null,outrosCustos:[],vendedor:null,updatedDate:new Date()}).netProfit,null);
});

test('commission follows the selected percentage of calculated project profit', () => {
 const finance = calculateProjectFinance({value:10000,material:2000,labor:3000,additionalCosts:[{value:1000}],installments:1});
 assert.equal(calculateProjectCommission(finance.grossProfit, 'captada'), 1260);
 assert.equal(calculateProjectCommission(finance.grossProfit, 'repassada'), 360);
 assert.equal(calculateProjectCommission(100.01, 'captada'), 35);
 assert.equal(calculateProjectCommission(100.05, 'repassada'), 10.01);
 assert.equal(calculateProjectCommission(0, 'captada'), 0);
});
