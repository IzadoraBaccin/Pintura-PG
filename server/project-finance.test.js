import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateProjectFinance, calculateProjectCommission } from '../src/project-finance.js';
import { projectSchema, projectData, projectView } from './projects.js';

test('Contour deducts 1.5% of total project value regardless of margin, with cent rounding', () => {
 const project = {value:10000,material:2000,labor:3000,additionalCosts:[{value:1000}],installments:1};
 const finance = calculateProjectFinance(project);
 assert.equal(finance.contourFee,150);
 assert.equal(finance.grossProfit,3850);
 assert.equal(finance.totalCosts,6000);
 assert.equal(finance.installmentValue,10000);
 assert.equal(calculateProjectFinance({...project,value:100.33}).contourFee,1.50);
 assert.equal(calculateProjectFinance({...project,value:101}).contourFee,1.52);
 for (const value of [6000,5000]) {
  const result = calculateProjectFinance({...project,value});
  assert.equal(result.contourFee,value * 0.015);
  assert.equal(result.grossProfit,value-6000-result.contourFee);
 }
 assert.equal(calculateProjectFinance({...project,value:0}).contourFee,0);
 const missing = calculateProjectFinance({...project,valueInformed:false});
 assert.equal(missing.contourFee,null);
 assert.equal(missing.grossProfit,null);
});

test('parcelamento preserva o total e concentra sobra de centavos na última parcela', () => {
 const p = {value:'100.00',material:'0.10',labor:'0.20',installments:3,additionalCosts:[{value:'0.10'},{value:'0.20'}]};
 const result = calculateProjectFinance(p);
 assert.equal(result.totalCosts, .6);
 assert.equal(result.grossProfit, 97.9);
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
 assert.equal(data.lucroLiquido,'55.75');
 assert.equal(projectData(projectSchema.parse({...input,netProfit:'-12.34'})).lucroLiquido,'-12.34');
 assert.equal(projectData(projectSchema.parse({...input,netProfit:0})).lucroLiquido,'0');
 for (const netProfit of ['1.001','1000000000000',Infinity]) assert.equal(projectSchema.safeParse({...input,netProfit}).success,false);
 assert.equal(data.nomeObra,'Obra A');
 assert.equal(data.cep,'12345678');
 for(const change of [{value:-1},{value:'10.001'},{value:'1000000000000'},{phone:'abc11999999999'},{cep:'abc12345678'}]) assert.equal(projectSchema.safeParse({...input,...change}).success,false);
 const view=projectView({id:'test',...data,outrosCustos:[{id:'frete',descricao:'Frete',valor:'1.5'}],vendedor:null,updatedDate:new Date()});
 assert.equal(view.other,1.5);
 assert.equal(view.value,100.01);
 assert.equal(view.valueInformed,true);
 assert.equal(view.netProfit,55.75);
 assert.equal(projectView({...data,id:'legacy',valorObra:null,lucroLiquido:null,outrosCustos:[],vendedor:null,updatedDate:new Date()}).netProfit,null);
});

test('commission follows the selected percentage of gross profit', () => {
 const finance = calculateProjectFinance({value:10000,material:2000,labor:3000,additionalCosts:[{value:1000}],installments:1});
 assert.equal(calculateProjectCommission(finance.grossProfit, 'captada'), 1347.5);
 assert.equal(calculateProjectCommission(finance.grossProfit, 'repassada'), 385);
 assert.equal(calculateProjectCommission(100.01, 'captada'), 35);
 assert.equal(calculateProjectCommission(100.05, 'repassada'), 10.01);
 assert.equal(calculateProjectCommission(0, 'captada'), 0);
});
